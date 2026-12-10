import { auth } from "@/auth";
import { jsonError, jsonOk } from "@/lib/api";
import {
  deleteTimesheetArchive,
  restoreTimesheetArchive,
} from "@/lib/timesheet-archive";

type RouteContext = { params: Promise<{ id: string }> };

/** Pulihkan timesheet bulan berjalan dari cadangan. */
export async function POST(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const result = await restoreTimesheetArchive(id, session.user.id);

  if (!result.ok) {
    return jsonError(result.error, result.status);
  }

  return jsonOk({ timesheetId: result.timesheetId });
}

/** Hapus cadangan secara permanen tanpa memulihkan. */
export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const { id } = await context.params;
  const result = await deleteTimesheetArchive(id, session.user.id);
  if (result.count === 0) {
    return jsonError("Data cadangan tidak ditemukan.", 404);
  }

  return jsonOk({ deleted: true });
}
