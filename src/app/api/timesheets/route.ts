import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { timesheetCreateSchema } from "@/lib/validation";
import { firstIssue, jsonError, jsonOk } from "@/lib/api";
import { daysInMonth } from "@/lib/dates";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const timesheets = await prisma.timesheet.findMany({
    where: { userId: session.user.id },
    orderBy: [{ year: "desc" }, { month: "desc" }],
    include: { _count: { select: { entries: true } } },
  });
  return jsonOk({ timesheets });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const body = await request.json().catch(() => null);
  const parsed = timesheetCreateSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 422);

  const { month, year, code } = parsed.data;
  const existing = await prisma.timesheet.findUnique({
    where: { userId_month_year: { userId: session.user.id, month, year } },
  });
  if (existing) {
    return jsonError("Timesheet untuk periode tersebut sudah ada.", 409);
  }

  const timesheet = await prisma.timesheet.create({
    data: { userId: session.user.id, month, year, code },
  });

  return jsonOk(
    { timesheet, days: daysInMonth(year, month) },
    201
  );
}
