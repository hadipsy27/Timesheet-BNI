import { MONTH_ABBR_EN } from "@/lib/dates";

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
 * Timesheet_{MMM}_{YYYY}_ {Template}_{Nama}.xlsx
 * Example: Timesheet_Nov_2026_ SDD_Hadi-Prasetyo.xlsx
 */
export function buildFileName(
  month: number,
  year: number,
  template: string,
  userName: string
): string {
  const mm = MONTH_ABBR_EN[month - 1];
  const cleanTemplate = sanitize(template) || "SDD";
  const cleanName = sanitize(userName) || "User";
  return `Timesheet_${mm}_${year}_ ${cleanTemplate}_${cleanName}.xlsx`;
}
