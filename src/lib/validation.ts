import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(120),
  email: z.string().trim().email("Email tidak valid").max(200),
  password: z
    .string()
    .min(6, "Password minimal 6 karakter")
    .max(100, "Password terlalu panjang"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(120),
  npp: z.string().trim().max(50).optional().nullable(),
  divisi: z.string().trim().max(50).optional().nullable(),
  departemen: z.string().trim().max(50).optional().nullable(),
  kelompok: z.string().trim().max(50).optional().nullable(),
  examinerName: z
    .string()
    .trim()
    .min(1, "Nama pemeriksa wajib diisi")
    .max(120, "Nama pemeriksa terlalu panjang")
    .optional(),
  approverName: z
    .string()
    .trim()
    .min(1, "Nama penyetuju wajib diisi")
    .max(120, "Nama penyetuju terlalu panjang")
    .optional(),
  signatureImage: z
    .string()
    .max(2_500_000, "Ukuran tanda tangan terlalu besar")
    .refine(
      (value) => value === "" || /^data:image\/(png|jpe?g);base64,/i.test(value),
      "Format tanda tangan harus PNG atau JPG"
    )
    .optional()
    .nullable(),
});

export const preferencesSchema = z.object({
  defaultTemplate: z.string().trim().min(1, "Template wajib dipilih").max(50),
});

export const timesheetCreateSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
  code: z
    .string()
    .trim()
    .min(1, "Kode wajib diisi")
    .max(30, "Kode terlalu panjang"),
  template: z.string().trim().max(50).optional(),
});

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const statusValues = ["H", "C", "I", "S", "L"] as const;

export const entrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid"),
  checkIn: z
    .string()
    .regex(timeRegex, "Format jam harus HH:MM")
    .optional()
    .nullable()
    .or(z.literal("")),
  checkOut: z
    .string()
    .regex(timeRegex, "Format jam harus HH:MM")
    .optional()
    .nullable()
    .or(z.literal("")),
  status: z.enum(statusValues).optional().nullable().or(z.literal("")),
  project: z.string().trim().max(200).optional().nullable(),
  projectCode: z.string().trim().max(100).optional().nullable(),
  aipFitur: z.string().trim().max(200).optional().nullable(),
  aplikasiTerdampak: z.string().trim().max(200).optional().nullable(),
  activity: z.string().trim().max(500, "Kegiatan maksimal 500 karakter").optional().nullable(),
});

export const timesheetUpdateSchema = z.object({
  code: z.string().trim().min(1).max(30).optional(),
  template: z.string().trim().max(50).optional(),
  status: z.enum(["DRAFT", "FINAL"]).optional(),
  entries: z.array(entrySchema).max(31).optional(),
});

export type EntryInput = z.infer<typeof entrySchema>;
