import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { timesheetUpdateSchema } from "@/lib/validation";
import { firstIssue, jsonError, jsonOk } from "@/lib/api";
import { getTemplate } from "@/lib/templates";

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
    const status = entry.status || null;
    const clearTime = status === "C" || status === "I" || status === "S";
    if (!clearTime) {
      const hasIn = Boolean(entry.checkIn);
      const hasOut = Boolean(entry.checkOut);
      if (hasIn !== hasOut) {
        return jsonError(
          `Jam masuk dan jam pulang harus diisi berpasangan (${entry.date}).`,
          422
        );
      }
      if ((hasIn || hasOut) && !status) {
        return jsonError(
          `Status kehadiran wajib diisi jika jam kerja diisi (${entry.date}).`,
          422
        );
      }
    }
  }

  await prisma.$transaction([
    prisma.timesheet.update({
      where: { id: timesheet.id },
      data: {
        template: parsed.data.template ?? timesheet.template,
        status: parsed.data.status ?? timesheet.status,
      },
    }),
    ...entries.map((entry) => {
      const status = entry.status || null;
      const clearTime = status === "C" || status === "I" || status === "S";
      return prisma.timesheetEntry.upsert({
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
    }),
  ]);

  const updated = await findOwned(timesheet.id, session.user.id);
  return jsonOk({ timesheet: updated });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const timesheet = await findOwned(id, session.user.id);
  if (!timesheet) return jsonError("Timesheet tidak ditemukan", 404);

  await prisma.timesheet.delete({ where: { id: timesheet.id } });
  return new NextResponse(null, { status: 204 });
}
