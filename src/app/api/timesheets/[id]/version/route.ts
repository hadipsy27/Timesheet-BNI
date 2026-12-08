import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk } from "@/lib/api";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Versi ringan untuk mengecek apakah timesheet sudah berubah, tanpa mengambil
 * seluruh entri. Dipakai editor untuk mendeteksi konflik lebih awal.
 */
export async function GET(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const timesheet = await prisma.timesheet.findFirst({
    where: { id, userId: session.user.id },
    select: { updatedAt: true },
  });
  if (!timesheet) return jsonError("Timesheet tidak ditemukan", 404);

  const response = jsonOk({ updatedAt: timesheet.updatedAt });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
