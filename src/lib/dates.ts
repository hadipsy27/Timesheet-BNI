export const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export const MONTH_NAMES_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const MONTH_ABBR_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function periodLabel(month: number, year: number): string {
  return `${MONTH_NAMES_ID[month - 1]} ${year}`;
}

export function periodAbbr(month: number, year: number): string {
  return `${MONTH_ABBR_EN[month - 1]}_${year}`;
}

export function sheetName(month: number): string {
  return MONTH_NAMES_ID[month - 1].toUpperCase();
}

/** YYYY-MM-DD key in UTC for a given date. */
export function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function entryDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

/** Excel serial date (1900 date system, epoch 1899-12-30). */
export function excelDateSerial(year: number, month: number, day: number): number {
  const epoch = Date.UTC(1899, 11, 30);
  const target = Date.UTC(year, month - 1, day);
  return Math.round((target - epoch) / 86_400_000);
}

/** Convert "HH:MM" to an Excel day fraction. */
export function timeToFraction(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return (Number(match[1]) * 60 + Number(match[2])) / 1440;
}

export function fractionToMinutes(value: number): number {
  return Math.round(value * 1440);
}

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${hours}:${String(minutes).padStart(2, "0")}`;
}

export function minutesBetween(
  checkIn: string | null | undefined,
  checkOut: string | null | undefined
): number | null {
  if (!checkIn || !checkOut) return null;
  const inMin = timeToFraction(checkIn);
  const outMin = timeToFraction(checkOut);
  if (inMin === null || outMin === null) return null;
  return fractionToMinutes(outMin - inMin + (outMin < inMin ? 1 : 0));
}
