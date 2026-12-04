import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppHeader from "@/components/app-header";
import ProfileForm from "@/components/profile-form";

export const metadata: Metadata = { title: "Profil — Timesheet App" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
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
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen">
      <AppHeader userName={user.name} active="profile" />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Profil</h1>
          <p className="mt-1 text-sm text-slate-500">
            Data ini dipakai untuk mengisi header file Excel timesheet.
          </p>
        </div>
        <div className="card p-6">
          <ProfileForm profile={user} />
        </div>
      </main>
    </div>
  );
}
