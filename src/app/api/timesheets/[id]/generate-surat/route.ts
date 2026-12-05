import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";
import { generateSurat } from "@/lib/docx/surat";
import { buildSuratFileName } from "@/lib/docx/filename";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const timesheet = await prisma.timesheet.findFirst({
    where: { id, userId: session.user.id },
    include: {
      user: true,
      entries: { orderBy: { date: "asc" } },
    },
  });
  if (!timesheet) return jsonError("Timesheet tidak ditemukan", 404);

  const hasEntries = timesheet.entries.some(
    (entry) => entry.status || entry.checkIn || entry.checkOut
  );
  if (!hasEntries) {
    return jsonError(
      "Belum ada data kehadiran pada timesheet ini. Isi tabel terlebih dahulu.",
      400
    );
  }

  try {
    const buffer = await generateSurat({
      profile: {
        name: timesheet.user.name,
        npp: timesheet.user.npp,
        divisi: timesheet.user.divisi,
        departemen: timesheet.user.departemen,
        kelompok: timesheet.user.kelompok,
        examinerName: timesheet.user.examinerName,
        approverName: timesheet.user.approverName,
        signatureImage: timesheet.user.signatureImage,
      },
      month: timesheet.month,
      year: timesheet.year,
      entries: timesheet.entries,
    });

    const filename = buildSuratFileName(
      timesheet.month,
      timesheet.year,
      timesheet.user.name
    );
    const encoded = encodeURIComponent(filename);

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename.replace(
          /[^\x20-\x7E]/g,
          "_"
        )}"; filename*=UTF-8''${encoded}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Generate surat gagal:", error);
    return jsonError("Gagal membuat Surat Pernyataan Kehadiran.", 500);
  }
}
