export type TimesheetTemplate = {
  id: string;
  name: string;
  description: string;
  /** Nama file di docs/template */
  fileName: string;
};

/**
 * Katalog template timesheet. Untuk menambah template baru:
 * 1. Letakkan file .xlsx di docs/template.
 * 2. Tambahkan entri di bawah dengan struktur sel yang sama.
 */
export const TIMESHEET_TEMPLATES: TimesheetTemplate[] = [
  {
    id: "sdd",
    name: "SDD",
    description:
      "Template resmi timesheet SDD (ABSENSI MANUAL) dengan kolom status H/C/I/S/L, project, AIP fitur, dan kegiatan.",
    fileName: "sdd.xlsx",
  },
];

export const DEFAULT_TEMPLATE_ID = "sdd";

export function getTemplate(
  id: string | null | undefined
): TimesheetTemplate | undefined {
  return TIMESHEET_TEMPLATES.find((template) => template.id === id);
}

export function resolveTemplateId(id: string | null | undefined): string {
  return getTemplate(id)?.id ?? DEFAULT_TEMPLATE_ID;
}

export function templateName(id: string | null | undefined): string {
  return getTemplate(id)?.name ?? DEFAULT_TEMPLATE_ID.toUpperCase();
}
