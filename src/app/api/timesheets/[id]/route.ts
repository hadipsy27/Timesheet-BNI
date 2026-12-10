import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { timesheetUpdateSchema } from "@/lib/validation";
import { firstIssue, jsonError, jsonOk } from "@/lib/api";
import { getTemplate } from "@/lib/templates";
import {
  isCurrentPeriod,
  serializeArchiveEntries,
} from "@/lib/timesheet-archive";

type RouteContext = { params: Promise<{ id: string }> };

async function findOwned(id: string, userId: string) {
  return prisma.timesheet.findFirst({
    where: { id, userId },
    include: { entries: { orderBy: { date: "asc" } } },
  });
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const timesheet = await findOwned(id, session.user.id);
  if (!timesheet) return jsonError("Timesheet tidak ditemukan", 404);
  return jsonOk({ timesheet });
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const timesheet = await findOwned(id, session.user.id);
  if (!timesheet) return jsonError("Timesheet tidak ditemukan", 404);

  const body = await request.json().catch(() => null);
  const parsed = timesheetUpdateSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 422);

  if (parsed.data.template && !getTemplate(parsed.data.template)) {
    return jsonError("Template tidak dikenal.", 422);
  }

  const prefix = `${timesheet.year}-${String(timesheet.month).padStart(2, "0")}`;
  const entries = parsed.data.entries ?? [];

  for (const entry of entries) {
    if (!entry.date.startsWith(prefix)) {
      return jsonError("Tanggal tidak termasuk periode timesheet.", 422);
    }
  }

  if (!parsed.data.updatedAt) {
    return jsonError(
      "Versi data tidak dikirim. Muat ulang halaman lalu coba lagi.",
      428
    );
  }

  const expectedUpdatedAt = new Date(parsed.data.updatedAt);
  if (Number.isNaN(expectedUpdatedAt.getTime())) {
    return jsonError("Versi data tidak valid.", 422);
  }

  const updated = await prisma.$transaction(
    async (tx) => {
      // Cek versi dan naikkan updatedAt secara atomik. Jika timesheet sudah
      // diubah tab/perangkat lain, updateMany tidak mengenai baris apa pun.
      const touched = await tx.timesheet.updateMany({
        where: { id: timesheet.id, updatedAt: expectedUpdatedAt },
        data: {
          template: parsed.data.template ?? timesheet.template,
          updatedAt: new Date(),
        },
      });
      if (touched.count === 0) return null;

      for (const entry of entries) {
        const status = entry.status || null;
        const clearTime = status === "C" || status === "I" || status === "S";
        await tx.timesheetEntry.upsert({
          where: {
            timesheetId_date: {
              timesheetId: timesheet.id,
              date: new Date(`${entry.date}T00:00:00.000Z`),
            },
          },
          create: {
            timesheetId: timesheet.id,
            date: new Date(`${entry.date}T00:00:00.000Z`),
            checkIn: clearTime ? null : entry.checkIn || null,
            checkOut: clearTime ? null : entry.checkOut || null,
            status,
            project: entry.project || null,
            projectCode: entry.projectCode || null,
            aipFitur: entry.aipFitur || null,
            aplikasiTerdampak: entry.aplikasiTerdampak || null,
            activity: entry.activity || null,
          },
          update: {
            checkIn: clearTime ? null : entry.checkIn || null,
            checkOut: clearTime ? null : entry.checkOut || null,
            status,
            project: entry.project || null,
            projectCode: entry.projectCode || null,
            aipFitur: entry.aipFitur || null,
            aplikasiTerdampak: entry.aplikasiTerdampak || null,
            activity: entry.activity || null,
          },
        });
      }

      return tx.timesheet.findUnique({
        where: { id: timesheet.id },
        include: { entries: { orderBy: { date: "asc" } } },
      });
    },
    // Beri ruang lebih untuk 31 upsert ke database eksternal.
    { maxWait: 5000, timeout: 15000 }
  );

  if (!updated) {
    return jsonError(
      "Timesheet sudah diubah di tab/perangkat lain. Muat ulang halaman untuk melihat data terbaru.",
      409
    );
  }

  return jsonOk({ timesheet: updated });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const timesheet = await findOwned(id, session.user.id);
  if (!timesheet) return jsonError("Timesheet tidak ditemukan", 404);

  // Timesheet bulan berjalan dicadangkan lebih dulu agar bisa dipulihkan,
  // sedangkan periode lama tetap dihapus permanen.
  const archived = isCurrentPeriod(timesheet.month, timesheet.year);

  if (archived) {
    await prisma.$transaction(
      async (tx) => {
        await tx.timesheetArchive.create({
          data: {
            userId: timesheet.userId,
            month: timesheet.month,
            year: timesheet.year,
            code: timesheet.code,
            template: timesheet.template,
            entryCount: timesheet.entries.length,
            entries: serializeArchiveEntries(timesheet.entries),
          },
        });
        await tx.timesheet.delete({ where: { id: timesheet.id } });
      },
      { maxWait: 5000, timeout: 15000 }
    );
  } else {
    await prisma.timesheet.delete({ where: { id: timesheet.id } });
  }

  return jsonOk({ archived });
}
