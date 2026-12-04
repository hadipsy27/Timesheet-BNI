import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { profileSchema } from "@/lib/validation";
import { firstIssue, jsonError, jsonOk } from "@/lib/api";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      npp: true,
      divisi: true,
      departemen: true,
      kelompok: true,
      examinerName: true,
      approverName: true,
      signatureImage: true,
    },
  });
  if (!user) return jsonError("User tidak ditemukan", 404);
  return jsonOk({ user });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const body = await request.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error), 422);

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name: parsed.data.name,
      npp: parsed.data.npp || null,
      divisi: parsed.data.divisi || null,
      departemen: parsed.data.departemen || null,
      kelompok: parsed.data.kelompok || null,
      ...(parsed.data.examinerName
        ? { examinerName: parsed.data.examinerName }
        : {}),
      ...(parsed.data.approverName
        ? { approverName: parsed.data.approverName }
        : {}),
      ...(parsed.data.signatureImage !== undefined
        ? { signatureImage: parsed.data.signatureImage || null }
        : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      npp: true,
      divisi: true,
      departemen: true,
      kelompok: true,
      examinerName: true,
      approverName: true,
      signatureImage: true,
    },
  });
  return jsonOk({ user });
}
