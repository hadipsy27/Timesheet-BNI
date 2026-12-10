import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppHeader from "@/components/app-header";
import CreateTimesheetForm from "@/components/create-timesheet-form";
import RestoreTimesheetButton from "@/components/restore-timesheet-button";
import { MONTH_NAMES_ID, periodLabel } from "@/lib/dates";
import { TIMESHEET_TEMPLATES, templateName } from "@/lib/templates";
import { listRestorableArchives } from "@/lib/timesheet-archive";

export const metadata: Metadata = { title: "Timesheet — Timesheet App" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [user, restorableArchives] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        timesheets: {
          orderBy: [{ year: "desc" }, { month: "desc" }],
          include: { _count: { select: { entries: true } } },
        },
      },
    }),
    listRestorableArchives(session.user.id),
  ]);
  if (!user) redirect("/login");

  const incompleteProfile = !user.npp || !user.divisi;
  const totalEntries = user.timesheets.reduce(
    (total, item) => total + item._count.entries,
    0
  );

  return (
    <div className="min-h-screen">
      <AppHeader userName={user.name} active="dashboard" />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">
            Halo, {user.name.split(" ")[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola timesheet bulanan dan unduh file Excel siap cetak.
          </p>
        </div>

        {incompleteProfile ? (
          <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center">
            <p className="text-sm text-amber-800">
              Lengkapi NPP, divisi, departemen, dan kelompok agar header Excel
              terisi dengan benar.
            </p>
            <Link
              href="/dashboard/profile"
              className="text-sm font-semibold text-amber-900 underline"
            >
              Lengkapi profil
            </Link>
          </div>
        ) : null}

        {restorableArchives.length > 0 ? (
          <section className="mb-6 rounded-xl border border-brand-200 bg-brand-50 px-4 py-4">
            <h2 className="text-sm font-semibold text-brand-900">
              Data terhapus bulan ini
            </h2>
            <p className="mt-1 text-xs text-brand-800">
              Timesheet bulan berjalan yang dihapus masih dapat dipulihkan
              beserta seluruh entrinya.
            </p>
            <ul className="mt-3 space-y-2">
              {restorableArchives.map((archive) => (
                <li
                  key={archive.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-brand-100 bg-white px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {periodLabel(archive.month, archive.year)} ·{" "}
                      {archive.entryCount} entri
                    </p>
                    <p className="text-xs text-slate-500">
                      Dihapus{" "}
                      {archive.deletedAt.toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Jakarta",
                      })}
                    </p>
                  </div>
                  <RestoreTimesheetButton archiveId={archive.id} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <p className="text-sm text-slate-500">Total timesheet</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {user.timesheets.length}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-sm text-slate-500">Entri tercatat</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {totalEntries}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-sm text-slate-500">Periode terakhir</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {user.timesheets[0]
                ? `${MONTH_NAMES_ID[user.timesheets[0].month - 1]} ${
                    user.timesheets[0].year
                  }`
                : "—"}
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Timesheet saya
              </h2>
            </div>

            {user.timesheets.length === 0 ? (
              <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-2xl">
                  📄
                </div>
                <h3 className="font-semibold text-slate-900">
                  Belum ada timesheet
                </h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Buat timesheet pertama Anda dengan memilih bulan dan tahun di
                  panel sebelah.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {user.timesheets.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/dashboard/timesheets/${item.id}`}
                      className="card flex items-center justify-between gap-4 p-4 transition hover:border-brand-300 hover:shadow-md"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                          <span className="text-[10px] font-semibold uppercase">
                            {MONTH_NAMES_ID[item.month - 1].slice(0, 3)}
                          </span>
                          <span className="text-sm font-bold">{item.year}</span>
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {periodLabel(item.month, item.year)}
                          </p>
                          <p className="text-sm text-slate-500">
                            Template {templateName(item.template)} ·{" "}
                            {item._count.entries} entri
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400">→</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside>
            <div className="card p-5">
              <h2 className="mb-1 text-lg font-semibold text-slate-900">
                Buat timesheet
              </h2>
              <p className="mb-4 text-sm text-slate-500">
                Satu periode hanya bisa dibuat sekali.
              </p>
              <CreateTimesheetForm
                templates={TIMESHEET_TEMPLATES}
                defaultTemplate={user.defaultTemplate}
              />
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
