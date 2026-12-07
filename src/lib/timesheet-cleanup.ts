import { prisma } from "@/lib/prisma";

export type TimesheetPeriod = {
  month: number;
  year: number;
};

/**
 * Menentukan bulan berjalan berdasarkan zona waktu Asia/Jakarta (WIB).
 * Contoh: 10 Desember 2026 -> Desember 2026.
 */
export function currentMonthInJakarta(now = new Date()): TimesheetPeriod {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);

  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
  };
}

/** Filter Prisma: semua timesheet sebelum bulan berjalan. */
function beforePeriodFilter(period: TimesheetPeriod) {
  return {
    OR: [
      { year: { lt: period.year } },
      { year: period.year, month: { lt: period.month } },
    ],
  };
}

export async function countTimesheetsBeforePeriod(period: TimesheetPeriod) {
  return prisma.timesheet.count({
    where: beforePeriodFilter(period),
  });
}

/**
 * Menghapus seluruh timesheet milik semua user sebelum bulan berjalan.
 * Contoh: pada Desember 2026, timesheet Januari–November 2026 dan semua
 * tahun sebelumnya ikut terhapus.
 * Entri harian ikut terhapus karena relasi memakai onDelete: Cascade.
 */
export async function deleteTimesheetsBeforePeriod(period: TimesheetPeriod) {
  return prisma.timesheet.deleteMany({
    where: beforePeriodFilter(period),
  });
}
