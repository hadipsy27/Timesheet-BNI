import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";
import { generateWorkbook } from "@/lib/excel/generate";
import { buildFileName } from "@/lib/excel/filename";
import { templateName } from "@/lib/templates";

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

  try {
    const buffer = await generateWorkbook({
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
      templateId: timesheet.template,
      entries: timesheet.entries,
    });

    const filename = buildFileName(
      timesheet.month,
      timesheet.year,
      templateName(timesheet.template),
      timesheet.user.name
    );
    const encoded = encodeURIComponent(filename);

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename.replace(
          /[^\x20-\x7E]/g,
          "_"
        )}"; filename*=UTF-8''${encoded}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Generate timesheet gagal:", error);
    return jsonError("Gagal membuat file Excel.", 500);
  }
}
