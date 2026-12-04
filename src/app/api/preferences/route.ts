import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { preferencesSchema } from "@/lib/validation";
import { firstIssue, jsonError, jsonOk } from "@/lib/api";
import { getTemplate } from "@/lib/templates";

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const body = await request.json().catch(() => null);
  const parsed = preferencesSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 422);

  if (!getTemplate(parsed.data.defaultTemplate)) {
    return jsonError("Template tidak dikenal.", 422);
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: { defaultTemplate: parsed.data.defaultTemplate },
    select: { defaultTemplate: true },
  });

  return jsonOk({ user });
}
