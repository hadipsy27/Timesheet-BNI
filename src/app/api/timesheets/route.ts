import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { timesheetCreateSchema } from "@/lib/validation";
import { firstIssue, jsonError, jsonOk } from "@/lib/api";
import { daysInMonth } from "@/lib/dates";
import { getTemplate, resolveTemplateId } from "@/lib/templates";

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

  const { month, year, template: requestedTemplate } = parsed.data;
  if (requestedTemplate && !getTemplate(requestedTemplate)) {
    return jsonError("Template tidak dikenal.", 422);
  }

  const existing = await prisma.timesheet.findUnique({
    where: { userId_month_year: { userId: session.user.id, month, year } },
  });
  if (existing) {
    return jsonError("Timesheet untuk periode tersebut sudah ada.", 409);
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { defaultTemplate: true },
  });

  const templateId = resolveTemplateId(
    requestedTemplate ?? user?.defaultTemplate
  );
  const template = getTemplate(templateId);

  const timesheet = await prisma.timesheet.create({
    data: {
      userId: session.user.id,
      month,
      year,
      code: template?.name ?? "SDD",
      template: templateId,
    },
  });

  return jsonOk(
    { timesheet, days: daysInMonth(year, month) },
    201
  );
}
