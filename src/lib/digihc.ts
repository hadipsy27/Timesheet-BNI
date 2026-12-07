// Worker harus dievaluasi sebelum pdf-parse agar polyfill DOMMatrix/ImageData
// dari @napi-rs/canvas tersedia (dibutuhkan pdfjs-dist di serverless/Vercel).
import { CanvasFactory } from "pdf-parse/worker";
import { PDFParse } from "pdf-parse";
import { MONTH_NAMES_EN, MONTH_NAMES_ID } from "@/lib/dates";
import { getHoliday } from "@/lib/holidays";

export type DigiHcRow = {
  /** Tanggal dalam format YYYY-MM-DD */
  date: string;
  day: number;
  checkIn: string | null;
  checkOut: string | null;
  /** Status yang dipetakan ke kode aplikasi: H/C/I/S/L, atau null (libur). */
  status: "H" | "C" | "I" | "S" | "L" | null;
  /** Kode asli dari kolom Ket DigiHC, mis. "H", "LIB", "CT1". */
  rawStatus: string;
};

export type DigiHcParseResult = {
  rows: DigiHcRow[];
  warnings: string[];
};

const MONTH_LOOKUP = new Map<string, number>();
for (let index = 0; index < 12; index += 1) {
  const id = MONTH_NAMES_ID[index];
  const en = MONTH_NAMES_EN[index];
  MONTH_LOOKUP.set(id.toLowerCase(), index + 1);
  MONTH_LOOKUP.set(id.slice(0, 3).toLowerCase(), index + 1);
  MONTH_LOOKUP.set(en.toLowerCase(), index + 1);
  MONTH_LOOKUP.set(en.slice(0, 3).toLowerCase(), index + 1);
}

const CUTI_CODES = new Set([
  "C",
  "CB",
  "CH",
  "CT1",
  "CT2",
  "CTT",
  "CLT",
  "PCT",
]);
const SAKIT_CODES = new Set(["S", "SK1", "SK2", "SK3"]);
const IZIN_CODES = new Set([
  "I",
  "IB",
  "P",
  "PF",
  "D1",
  "DP",
  "DT",
  "D",
  "KD",
  "PB",
]);
const LIBUR_CODES = new Set(["LIB", "HI", "LF"]);
const HADIR_CODES = new Set(["H", "T", "TK"]);
const LEMBUR_CODES = new Set(["L"]);

// Pulang pukul 21.30 atau lebih dihitung lembur.
const OVERTIME_CHECKOUT = "21:30";

type MappedStatus = {
  status: DigiHcRow["status"];
  known: boolean;
};

function mapStatus(raw: string): MappedStatus {
  const code = raw.trim().toUpperCase();
  if (!code) return { status: null, known: true };
  if (HADIR_CODES.has(code)) return { status: "H", known: true };
  if (CUTI_CODES.has(code)) return { status: "C", known: true };
  if (SAKIT_CODES.has(code)) return { status: "S", known: true };
  if (IZIN_CODES.has(code)) return { status: "I", known: true };
  if (LEMBUR_CODES.has(code)) return { status: "L", known: true };
  if (LIBUR_CODES.has(code)) return { status: null, known: true };
  return { status: null, known: false };
}

function normalizeCell(value: unknown): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

/** "08:20:52" -> "08:20"; "-" / kosong -> null */
function normalizeTime(value: unknown): string | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(
    normalizeCell(value)
  );
  if (!match) return null;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function parseDate(
  value: unknown
): { year: number; month: number; day: number; date: string } | null {
  const match = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(
    normalizeCell(value)
  );
  if (!match) return null;
  const day = Number(match[1]);
  const month = MONTH_LOOKUP.get(match[2].toLowerCase());
  const year = Number(match[3]);
  if (!month || day < 1 || day > 31) return null;
  return {
    year,
    month,
    day,
    date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
      2,
      "0"
    )}`,
  };
}

/**
 * Membaca PDF laporan kehadiran DigiHC dan mengambil jam masuk, jam pulang,
 * serta status kehadiran per tanggal.
 */
export async function parseDigiHcPdf(
  buffer: Buffer
): Promise<DigiHcParseResult> {
  const parser = new PDFParse({
    data: new Uint8Array(buffer),
    CanvasFactory,
  });
  const warnings: string[] = [];
  const byDate = new Map<string, DigiHcRow>();

  try {
    const result = await parser.getTable();

    for (const page of result.pages) {
      for (const table of page.tables) {
        if (!table || table.length < 2) continue;

        const header = table[0].map((cell) => normalizeCell(cell).toLowerCase());
        const dateIndex = header.findIndex((cell) => cell.includes("tanggal"));
        const inIndex = header.findIndex((cell) => cell.includes("check in"));
        const outIndex = header.findIndex((cell) => cell.includes("check out"));
        const statusIndex = header.findIndex((cell) => cell === "ket");
        if (dateIndex < 0 || statusIndex < 0) continue;

        for (let index = 1; index < table.length; index += 1) {
          const cells = table[index];
          const parsedDate = parseDate(cells[dateIndex]);
          if (!parsedDate) continue;

          const rawStatus = normalizeCell(cells[statusIndex]);
          const mapped = mapStatus(rawStatus);

          const inTime = normalizeTime(cells[inIndex]);
          const outTime = normalizeTime(cells[outIndex]);
          const hasClock = Boolean(inTime || outTime);
          const weekday = new Date(
            Date.UTC(parsedDate.year, parsedDate.month - 1, parsedDate.day)
          ).getUTCDay();
          const isWeekend = weekday === 0 || weekday === 6;
          const isNonWorking = isWeekend || Boolean(getHoliday(parsedDate.date));

          // Masuk pada Sabtu/Minggu atau hari libur dihitung lembur, bukan
          // hadir. Jam masuk dan pulang tetap dipertahankan meskipun kode
          // PDF-nya LIB.
          let status = mapped.status;
          if (isNonWorking && hasClock) {
            status = "L";
          }

          // Pulang pukul 21.30 atau lebih juga dihitung lembur.
          if (
            (status === "H" || status === "L") &&
            outTime &&
            outTime >= OVERTIME_CHECKOUT
          ) {
            status = "L";
          }

          if (!mapped.known && !(isNonWorking && hasClock)) {
            warnings.push(
              `Status "${rawStatus}" pada ${parsedDate.date} tidak dikenali dan dilewati.`
            );
          }

          const keepTimes = status === "H" || status === "L";
          const checkIn = keepTimes ? inTime : null;
          const checkOut = keepTimes ? outTime : null;

          if (
            (status === "H" || status === "L") &&
            Boolean(inTime) !== Boolean(outTime)
          ) {
            warnings.push(
              `${parsedDate.date}: jam masuk/pulang belum lengkap, baris akan ditandai merah tetapi tetap bisa disimpan/diekspor.`
            );
          }

          byDate.set(parsedDate.date, {
            date: parsedDate.date,
            day: parsedDate.day,
            checkIn,
            checkOut,
            status,
            rawStatus,
          });
        }
      }
    }
  } finally {
    await parser.destroy();
  }

  const rows = Array.from(byDate.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  if (rows.length === 0) {
    warnings.unshift(
      "Tidak ada baris kehadiran yang terbaca. Pastikan file adalah laporan DigiHC (PDF)."
    );
  }

  return { rows, warnings };
}
