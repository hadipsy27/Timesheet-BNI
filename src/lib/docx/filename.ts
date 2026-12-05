import { MONTH_NAMES_ID } from "@/lib/dates";

const ILLEGAL = /[\\/:*?"<>|]/g;

function sanitize(part: string): string {
  return part
    .replace(ILLEGAL, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Surat Pernyataan Kehadiran OS BNI - {Nama} - {Bulan} {Tahun}.docx
 */
export function buildSuratFileName(
  month: number,
  year: number,
  userName: string
): string {
  const cleanName = sanitize(userName) || "User";
  const period = `${MONTH_NAMES_ID[month - 1] ?? month} ${year}`;
  return `Surat Pernyataan Kehadiran OS BNI - ${cleanName} - ${period}.docx`;
}
