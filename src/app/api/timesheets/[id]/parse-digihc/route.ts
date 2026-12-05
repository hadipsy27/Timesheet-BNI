import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/api";
import { parseDigiHcPdf } from "@/lib/digihc";

export const runtime = "nodejs";
export const maxDuration = 60;

type RouteContext = { params: Promise<{ id: string }> };

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const timesheet = await prisma.timesheet.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true, month: true, year: true },
  });
  if (!timesheet) return jsonError("Timesheet tidak ditemukan", 404);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return jsonError("File PDF tidak ditemukan.", 422);
  }
  if (file.size === 0) return jsonError("File PDF kosong.", 422);
  if (file.size > MAX_FILE_SIZE) {
    return jsonError("Ukuran PDF maksimal 10 MB.", 422);
  }
  if (file.type && file.type !== "application/pdf") {
    return jsonError("File harus berupa PDF.", 422);
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseDigiHcPdf(buffer);

    const prefix = `${timesheet.year}-${String(timesheet.month).padStart(
      2,
      "0"
    )}`;
    const rows = parsed.rows.filter((row) => row.date.startsWith(prefix));
    const outside = parsed.rows.length - rows.length;

    if (rows.length === 0) {
      return jsonError(
        `PDF tidak berisi data untuk periode ${timesheet.month}/${timesheet.year}.`,
        422
      );
    }

    return jsonOk({
      rows,
      warnings: parsed.warnings,
      total: parsed.rows.length,
      matched: rows.length,
      outside,
    });
  } catch (error) {
    console.error("Gagal mem-parsing PDF DigiHC:", error);
    return jsonError(
      "Gagal membaca PDF. Pastikan file adalah laporan kehadiran DigiHC yang valid.",
      422
    );
  }
}
