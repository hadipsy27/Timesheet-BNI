import { prisma } from "@/lib/prisma";
import {
  currentMonthInJakarta,
  type TimesheetPeriod,
} from "@/lib/timesheet-cleanup";

export type ArchivedEntry = {
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: string | null;
  project: string | null;
  projectCode: string | null;
  aipFitur: string | null;
  aplikasiTerdampak: string | null;
  activity: string | null;
};

type TimesheetWithEntries = {
  userId: string;
  month: number;
  year: number;
  code: string;
  template: string;
  entries: Array<{
    date: Date;
    checkIn: string | null;
    checkOut: string | null;
    status: string | null;
    project: string | null;
    projectCode: string | null;
    aipFitur: string | null;
    aplikasiTerdampak: string | null;
    activity: string | null;
  }>;
};

/** Apakah periode timesheet sama dengan bulan berjalan (Asia/Jakarta)? */
export function isCurrentPeriod(
  month: number,
  year: number,
  now = new Date()
): boolean {
  const period = currentMonthInJakarta(now);
  return month === period.month && year === period.year;
}

/** Ubah entri database menjadi bentuk JSON yang disimpan di cadangan. */
export function serializeArchiveEntries(
  entries: TimesheetWithEntries["entries"]
): ArchivedEntry[] {
  return entries.map((entry) => ({
    date: entry.date.toISOString().slice(0, 10),
    checkIn: entry.checkIn,
    checkOut: entry.checkOut,
    status: entry.status,
    project: entry.project,
    projectCode: entry.projectCode,
    aipFitur: entry.aipFitur,
    aplikasiTerdampak: entry.aplikasiTerdampak,
    activity: entry.activity,
  }));
}

/** Daftar cadangan yang masih bisa dipulihkan (bulan berjalan saja). */
export async function listRestorableArchives(userId: string) {
  const period = currentMonthInJakarta();
  return prisma.timesheetArchive.findMany({
    where: { userId, month: period.month, year: period.year },
    orderBy: { deletedAt: "desc" },
  });
}

type RestoreResult =
  | { ok: true; timesheetId: string }
  | { ok: false; status: number; error: string };

/** Pulihkan timesheet dari cadangan, lalu hapus cadangannya. */
export async function restoreTimesheetArchive(
  archiveId: string,
  userId: string
): Promise<RestoreResult> {
  const archive = await prisma.timesheetArchive.findFirst({
    where: { id: archiveId, userId },
  });

  if (!archive) {
    return { ok: false, status: 404, error: "Data cadangan tidak ditemukan." };
  }

  if (!isCurrentPeriod(archive.month, archive.year)) {
    return {
      ok: false,
      status: 422,
      error: "Hanya timesheet bulan berjalan yang dapat dipulihkan.",
    };
  }

  const existing = await prisma.timesheet.findFirst({
    where: { userId, month: archive.month, year: archive.year },
  });
  if (existing) {
    return {
      ok: false,
      status: 409,
      error:
        "Timesheet untuk periode ini sudah ada. Hapus atau gunakan timesheet tersebut lebih dulu.",
    };
  }

  const rawEntries = Array.isArray(archive.entries)
    ? (archive.entries as unknown as ArchivedEntry[])
    : [];
  const entries = rawEntries.filter(
    (entry) => typeof entry?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
  );

  const created = await prisma.$transaction(async (tx) => {
    const timesheet = await tx.timesheet.create({
      data: {
        userId,
        month: archive.month,
        year: archive.year,
        code: archive.code,
        template: archive.template,
        entries: {
          create: entries.map((entry) => ({
            date: new Date(`${entry.date}T00:00:00.000Z`),
            checkIn: entry.checkIn ?? null,
            checkOut: entry.checkOut ?? null,
            status: entry.status ?? null,
            project: entry.project ?? null,
            projectCode: entry.projectCode ?? null,
            aipFitur: entry.aipFitur ?? null,
            aplikasiTerdampak: entry.aplikasiTerdampak ?? null,
            activity: entry.activity ?? null,
          })),
        },
      },
    });

    await tx.timesheetArchive.delete({ where: { id: archive.id } });
    return timesheet;
  });

  return { ok: true, timesheetId: created.id };
}

/** Hapus cadangan secara permanen (tanpa memulihkan). */
export async function deleteTimesheetArchive(id: string, userId: string) {
  return prisma.timesheetArchive.deleteMany({ where: { id, userId } });
}

/** Jumlah cadangan sebelum periode tertentu (dipakai cron dry-run). */
export async function countArchivesBeforePeriod(period: TimesheetPeriod) {
  return prisma.timesheetArchive.count({
    where: {
      OR: [
        { year: { lt: period.year } },
        { year: period.year, month: { lt: period.month } },
      ],
    },
  });
}

/** Bersihkan cadangan yang periodenya sudah lewat. */
export async function deleteArchivesBeforePeriod(period: TimesheetPeriod) {
  return prisma.timesheetArchive.deleteMany({
    where: {
      OR: [
        { year: { lt: period.year } },
        { year: period.year, month: { lt: period.month } },
      ],
    },
  });
}
