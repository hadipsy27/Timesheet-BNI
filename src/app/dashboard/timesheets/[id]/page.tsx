import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AppHeader from "@/components/app-header";
import TimesheetEditor from "@/components/timesheet-editor";
import { dateKey } from "@/lib/dates";
import { TIMESHEET_TEMPLATES } from "@/lib/templates";

export const metadata: Metadata = { title: "Editor Timesheet — Timesheet App" };

export default async function TimesheetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  const timesheet = await prisma.timesheet.findFirst({
    where: { id, userId: session.user.id },
    include: {
      user: true,
      entries: { orderBy: { date: "asc" } },
    },
  });
  if (!timesheet) notFound();

  return (
    <div className="min-h-screen">
      <AppHeader userName={timesheet.user.name} active="dashboard" />
      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <TimesheetEditor
          userName={timesheet.user.name}
          templates={TIMESHEET_TEMPLATES}
          timesheet={{
            id: timesheet.id,
            month: timesheet.month,
            year: timesheet.year,
            code: timesheet.code,
            template: timesheet.template,
            status: timesheet.status,
          }}
          initialEntries={timesheet.entries.map((entry) => ({
            date: dateKey(entry.date),
            checkIn: entry.checkIn,
            checkOut: entry.checkOut,
            status: entry.status,
            project: entry.project,
            projectCode: entry.projectCode,
            aipFitur: entry.aipFitur,
            aplikasiTerdampak: entry.aplikasiTerdampak,
            activity: entry.activity,
          }))}
        />
      </main>
    </div>
  );
}
