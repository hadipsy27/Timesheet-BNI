import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppHeader from "@/components/app-header";
import TemplateList from "@/components/template-list";
import { TIMESHEET_TEMPLATES } from "@/lib/templates";

export const metadata: Metadata = { title: "Template — Timesheet App" };

export default async function TemplatesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, defaultTemplate: true },
  });
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen">
      <AppHeader userName={user.name} active="templates" />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Template Timesheet
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pilih template default untuk timesheet baru. Template juga bisa
            diganti per timesheet di halaman editor.
          </p>
        </div>

        <TemplateList
          templates={TIMESHEET_TEMPLATES}
          defaultTemplate={user.defaultTemplate}
        />

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Template menentukan layout file Excel yang dihasilkan. Pastikan
          template yang dipilih sesuai dengan kebutuhan divisi/kelompok Anda.
        </div>
      </main>
    </div>
  );
}
