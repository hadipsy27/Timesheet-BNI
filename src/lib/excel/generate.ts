import ExcelJS from "exceljs";
import fs from "node:fs/promises";
import path from "node:path";
import {
  dateKey,
  excelDateSerial,
  sheetName,
  timeToFraction,
  daysInMonth,
} from "@/lib/dates";
import {
  TIMESHEET_TEMPLATES,
  getTemplate,
  resolveTemplateId,
} from "@/lib/templates";

export type GenerateProfile = {
  name: string;
  npp?: string | null;
  divisi?: string | null;
  departemen?: string | null;
  kelompok?: string | null;
  examinerName?: string | null;
  approverName?: string | null;
  signatureImage?: string | null;
};

export type GenerateEntry = {
  date: Date | string;
  checkIn?: string | null;
  checkOut?: string | null;
  status?: string | null;
  project?: string | null;
  projectCode?: string | null;
  aipFitur?: string | null;
  aplikasiTerdampak?: string | null;
  activity?: string | null;
};

export type GenerateInput = {
  profile: GenerateProfile;
  month: number;
  year: number;
  templateId?: string | null;
  entries: GenerateEntry[];
};

const TEMPLATE_DAYS = 30;
const FIRST_DATA_ROW = 12;
const PROJECT_COLUMN = 11; // K
const PROJECT_CODE_COLUMN = 12; // L
const AIP_COLUMN = 13; // M
const APLIKASI_COLUMN = 14; // N
const ACTIVITY_COLUMN = 15; // O
const ACTIVITY_END_COLUMN = 18; // R
const GRAY_FILL = "FFD9D9D9";
const STATUS_COLUMN: Record<string, number> = {
  H: 6, // F
  C: 7, // G
  I: 8, // H
  S: 9, // I
  L: 10, // J
};

function templatePath(id?: string | null): string {
  const template =
    getTemplate(resolveTemplateId(id)) ?? TIMESHEET_TEMPLATES[0];
  return path.join(process.cwd(), "docs", "template", template.fileName);
}


type InternalWorksheet = ExcelJS.Worksheet & {
  _merges?: Record<
    string,
    { top: number; left: number; bottom: number; right: number }
  >;
  _unMergeMaster?: (master: ExcelJS.Cell) => void;
};

function cellHasValue(cell: ExcelJS.Cell): boolean {
  const value = cell.value;
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "object" && "formula" in value) return true;
  return true;
}

function setCellBorder(cell: ExcelJS.Cell, enabled: boolean) {
  // Ganti objek style (bukan memutasi) agar style yang dipakai bersama
  // antar baris tidak ikut berubah.
  cell.style = {
    ...(cell.style ?? {}),
    border: enabled
      ? {
          top: { style: "thin" },
          bottom: { style: "thin" },
          left: { style: "thin" },
          right: { style: "thin" },
        }
      : undefined,
  };
}

function clearBorders(
  ws: ExcelJS.Worksheet,
  topRow: number,
  bottomRow: number,
  leftColumn: number,
  rightColumn: number
) {
  for (let row = topRow; row <= bottomRow; row += 1) {
    const sheetRow = ws.getRow(row);
    for (let column = leftColumn; column <= rightColumn; column += 1) {
      setCellBorder(sheetRow.getCell(column), false);
    }
  }
}

function borderRange(
  ws: ExcelJS.Worksheet,
  topRow: number,
  bottomRow: number,
  leftColumn: number,
  rightColumn: number
) {
  for (let row = topRow; row <= bottomRow; row += 1) {
    const sheetRow = ws.getRow(row);
    for (let column = leftColumn; column <= rightColumn; column += 1) {
      sheetRow.getCell(column).border = {
        top: { style: "thin" },
        bottom: { style: "thin" },
        left: { style: "thin" },
        right: { style: "thin" },
      };
    }
  }
}

function rowHasValue(
  ws: ExcelJS.Worksheet,
  row: number,
  leftColumn: number,
  rightColumn: number
): boolean {
  const sheetRow = ws.getRow(row);
  for (let column = leftColumn; column <= rightColumn; column += 1) {
    if (cellHasValue(sheetRow.getCell(column))) return true;
  }
  return false;
}

function clearMergesFromRow(ws: ExcelJS.Worksheet, fromRow: number) {
  const internal = ws as InternalWorksheet;
  const keys = Object.keys(internal._merges ?? {});
  for (const address of keys) {
    const match = /^([A-Z]+)(\d+)$/.exec(address);
    if (!match) continue;
    if (Number(match[2]) < fromRow) continue;
    try {
      internal._unMergeMaster?.(ws.getCell(address));
    } catch {
      // ignore stale merges
    }
  }
}

function findRowByText(
  ws: ExcelJS.Worksheet,
  column: number,
  text: string
): number | null {
  for (let row = FIRST_DATA_ROW; row <= ws.rowCount; row += 1) {
    const value = ws.getRow(row).getCell(column).value;
    if (typeof value === "string" && value.trim() === text) return row;
  }
  return null;
}

function clearRowData(row: ExcelJS.Row) {
  for (let col = 6; col <= 10; col += 1) {
    row.getCell(col).value = null;
  }
  for (let col = APLIKASI_COLUMN; col <= ACTIVITY_END_COLUMN; col += 1) {
    row.getCell(col).value = null;
  }

  // Hapus sisa warna latar dari template agar penandaan abu-abu akhir pekan
  // tidak tertinggal di baris yang salah ketika periode berbeda.
  for (let col = 1; col <= ACTIVITY_END_COLUMN; col += 1) {
    const cell = row.getCell(col);
    cell.style = { ...(cell.style ?? {}), fill: undefined };
  }
}

/** Perkiraan jumlah baris teks untuk menentukan tinggi baris Excel. */
function estimateLines(text: string | null | undefined, charsPerLine: number) {
  if (!text) return 1;
  return text
    .split(/\r?\n/)
    .reduce(
      (total, part) => total + Math.max(1, Math.ceil(part.length / charsPerLine)),
      0
    );
}

function insertDataRows(ws: ExcelJS.Worksheet, count: number) {
  const styleSource = ws.getRow(FIRST_DATA_ROW + TEMPLATE_DAYS - 1);
  for (let index = 0; index < count; index += 1) {
    ws.spliceRows(FIRST_DATA_ROW + TEMPLATE_DAYS + index, 0, []);
    const target = ws.getRow(FIRST_DATA_ROW + TEMPLATE_DAYS + index);
    target.height = styleSource.height;
    for (let col = 1; col <= 28; col += 1) {
      target.getCell(col).style = styleSource.getCell(col).style;
    }
  }
}

function shiftImages(ws: ExcelJS.Worksheet, delta: number) {
  if (delta === 0) return;
  const images = ws.getImages();
  for (const image of images) {
    const range = image.range as unknown as {
      tl: { nativeRow: number; nativeCol: number };
      br?: { nativeRow: number; nativeCol: number };
    };
    if (range.tl.nativeRow >= FIRST_DATA_ROW + TEMPLATE_DAYS - 1) {
      range.tl.nativeRow += delta;
      if (range.br && typeof range.br.nativeRow === "number") {
        range.br.nativeRow += delta;
      }
    }
  }
}

type WorksheetMedia = { type?: string; imageId?: number };

type WorksheetWithMedia = ExcelJS.Worksheet & {
  _media?: WorksheetMedia[];
};

type WorkbookWithMedia = ExcelJS.Workbook & {
  media: Array<{ buffer?: Buffer; extension?: string; name?: string }>;
};

type TemplateImage = { imageId: string; range: unknown };

type ParsedSignature = {
  buffer: Buffer;
  extension: "png" | "jpeg";
};

function parseSignature(dataUrl: string): ParsedSignature | null {
  const match = /^data:image\/(png|jpe?g);base64,([\s\S]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0) return null;
  return {
    buffer,
    extension: match[1].toLowerCase() === "png" ? "png" : "jpeg",
  };
}

function isSignatureImage(image: {
  range: unknown;
}): boolean {
  const range = image.range as { tl?: { nativeRow?: number } } | undefined;
  return (range?.tl?.nativeRow ?? 0) >= FIRST_DATA_ROW;
}

/**
 * Menghapus gambar tanda tangan bawaan template beserta media-nya, agar tanda
 * tangan contoh tidak ikut terbawa ke file pengguna.
 */
function removeSignatureImages(
  workbook: ExcelJS.Workbook,
  ws: ExcelJS.Worksheet,
  images: TemplateImage[]
) {
  if (images.length === 0) return;

  const internal = ws as WorksheetWithMedia;
  const media = (workbook as WorkbookWithMedia).media;
  const selected = new Set<WorksheetMedia>(
    images as unknown as WorksheetMedia[]
  );
  internal._media = (internal._media ?? []).filter(
    (medium) => !selected.has(medium)
  );

  const ids = Array.from(
    new Set(images.map((image) => Number(image.imageId)))
  ).sort((a, b) => b - a);

  for (const id of ids) {
    if (!Number.isFinite(id) || id < 0 || id >= media.length) continue;
    media.splice(id, 1);

    // imageId adalah indeks media; geser referensi gambar setelahnya.
    for (const sheet of workbook.worksheets) {
      for (const other of sheet.getImages()) {
        const value = Number(other.imageId);
        if (value > id) {
          (other as unknown as { imageId: number }).imageId = value - 1;
        }
      }
    }
  }
}

type SignatureAnchor = {
  nativeCol: number;
  nativeColOff: number;
  nativeRow: number;
  nativeRowOff: number;
};

type SignatureRange = {
  tl: SignatureAnchor;
  br?: SignatureAnchor;
  ext?: { width: number; height: number };
  editAs?: string;
};

const EMU_PER_PIXEL = 9525;
const DEFAULT_COLUMN_WIDTH = 8.43;
const DEFAULT_ROW_HEIGHT = 15;
/** Porsi area tanda tangan yang dipakai gambar (sisanya jadi margin). */
const SIGNATURE_SCALE = 0.75;

function columnEmu(ws: ExcelJS.Worksheet, index: number) {
  const column = ws.getColumn(index + 1);
  const width = column.isCustomWidth
    ? column.width ?? DEFAULT_COLUMN_WIDTH
    : DEFAULT_COLUMN_WIDTH;
  // Lebar kolom Excel (karakter) -> piksel -> EMU.
  return Math.round(width * 7 + 5) * EMU_PER_PIXEL;
}

function rowEmu(ws: ExcelJS.Worksheet, index: number) {
  const row = ws.getRow(index + 1);
  const height = row.height ?? DEFAULT_ROW_HEIGHT;
  // Tinggi baris (poin) -> piksel -> EMU.
  return Math.round((height * 96) / 72) * EMU_PER_PIXEL;
}

function offsetEmu(size: (index: number) => number, count: number) {
  let total = 0;
  for (let index = 0; index < count; index += 1) total += size(index);
  return total;
}

function emuToCell(emu: number, size: (index: number) => number) {
  let remaining = Math.max(0, Math.round(emu));
  let index = 0;
  while (index < 16_000) {
    const current = size(index);
    if (remaining < current) return { index, offset: remaining };
    remaining -= current;
    index += 1;
  }
  return { index, offset: remaining };
}

/** Membaca dimensi gambar PNG/JPEG untuk menjaga rasio aslinya. */
function imageSize(buffer: Buffer, extension: "png" | "jpeg") {
  if (extension === "png" && buffer.length >= 24) {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (extension === "jpeg") {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buffer[offset + 1];
      const isSof =
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc;
      if (isSof) {
        return {
          width: buffer.readUInt16BE(offset + 7),
          height: buffer.readUInt16BE(offset + 5),
        };
      }
      const length = buffer.readUInt16BE(offset + 2);
      if (length <= 0) break;
      offset += 2 + length;
    }
  }
  return null;
}

/**
 * Menempatkan gambar tanda tangan di tengah blok Pemohon dengan ukuran lebih
 * kecil dan rasio asli terjaga.
 */
function placeSignatureImage(
  ws: ExcelJS.Worksheet,
  rangeValue: unknown,
  buffer: Buffer,
  extension: "png" | "jpeg"
) {
  const range = rangeValue as SignatureRange;
  const tl = range.tl;
  const br = range.br;
  if (!tl || !br) return;

  const colSize = (index: number) => columnEmu(ws, index);
  const rowSize = (index: number) => rowEmu(ws, index);

  const left = offsetEmu(colSize, tl.nativeCol) + tl.nativeColOff;
  const top = offsetEmu(rowSize, tl.nativeRow) + tl.nativeRowOff;
  const right = offsetEmu(colSize, br.nativeCol) + br.nativeColOff;
  const bottom = offsetEmu(rowSize, br.nativeRow) + br.nativeRowOff;
  const boxWidth = right - left;
  const boxHeight = bottom - top;
  if (boxWidth <= 0 || boxHeight <= 0) return;

  const size = imageSize(buffer, extension);
  const scale = size
    ? Math.min(
        (boxWidth * SIGNATURE_SCALE) / (size.width * EMU_PER_PIXEL),
        (boxHeight * SIGNATURE_SCALE) / (size.height * EMU_PER_PIXEL)
      )
    : SIGNATURE_SCALE;
  const width = size
    ? size.width * EMU_PER_PIXEL * scale
    : boxWidth * SIGNATURE_SCALE;
  const height = size
    ? size.height * EMU_PER_PIXEL * scale
    : boxHeight * SIGNATURE_SCALE;

  const targetLeft = left + Math.max(0, (boxWidth - width) / 2);
  const targetTop = top + Math.max(0, (boxHeight - height) / 2);
  const col = emuToCell(targetLeft, colSize);
  const row = emuToCell(targetTop, rowSize);

  tl.nativeCol = col.index;
  tl.nativeColOff = col.offset;
  tl.nativeRow = row.index;
  tl.nativeRowOff = row.offset;

  // Ukuran eksplisit (piksel) agar gambar tidak ikut melar mengikuti sel.
  delete range.br;
  range.ext = {
    width: Math.max(1, Math.round(width / EMU_PER_PIXEL)),
    height: Math.max(1, Math.round(height / EMU_PER_PIXEL)),
  };
  range.editAs = "oneCell";
}

/**
 * Menempelkan tanda tangan pengguna pada placeholder tanda tangan template.
 * Bila pengguna belum mengunggah tanda tangan, placeholder dihapus.
 */
function applySignature(
  workbook: ExcelJS.Workbook,
  ws: ExcelJS.Worksheet,
  signatureImage?: string | null
) {
  const signatureImages = ws.getImages().filter(isSignatureImage);
  if (signatureImages.length === 0) return;

  const parsed = signatureImage ? parseSignature(signatureImage) : null;
  if (!parsed) {
    removeSignatureImages(workbook, ws, signatureImages);
    return;
  }

  const [target, ...rest] = signatureImages;
  const media = (workbook as WorkbookWithMedia).media[Number(target.imageId)];
  if (media) {
    media.buffer = parsed.buffer;
    media.extension = parsed.extension;
    media.name = "signature";
  }

  placeSignatureImage(ws, target.range, parsed.buffer, parsed.extension);

  if (rest.length > 0) removeSignatureImages(workbook, ws, rest);
}


export async function generateWorkbook(input: GenerateInput): Promise<Buffer> {
  const { profile, month, year, templateId, entries } = input;
  const totalDays = daysInMonth(year, month);
  const entryMap = new Map<string, GenerateEntry>();
  for (const entry of entries) {
    const key =
      typeof entry.date === "string"
        ? entry.date.slice(0, 10)
        : dateKey(entry.date);
    entryMap.set(key, entry);
  }

  const workbook = new ExcelJS.Workbook();
  const buffer = await fs.readFile(templatePath(templateId));
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = workbook.worksheets[0];
  if (!ws) throw new Error("Template tidak memiliki worksheet");

  // 1. Sesuaikan jumlah baris data dengan jumlah hari pada bulan.
  const rowDelta = totalDays - TEMPLATE_DAYS;
  if (rowDelta > 0) {
    insertDataRows(ws, rowDelta);
  } else if (rowDelta < 0) {
    ws.spliceRows(FIRST_DATA_ROW + totalDays, Math.abs(rowDelta));
  }
  shiftImages(ws, rowDelta);

  const lastDataRow = FIRST_DATA_ROW + totalDays - 1;

  // Template asli menyimpan baris 12-36 dalam keadaan tersembunyi. Buka semua
  // baris data agar seluruh tanggal terlihat saat file dibuka pengguna.
  for (let rowNumber = FIRST_DATA_ROW; rowNumber <= lastDataRow; rowNumber += 1) {
    const row = ws.getRow(rowNumber);
    row.hidden = false;
    row.outlineLevel = 0;
  }

  // Buka file pada posisi awal, bukan pada sel terakhir template (N41).
  ws.views = ws.views.map((view) => ({ ...view, activeCell: "A1" }));

  // 2. Nama sheet mengikuti bulan.
  ws.name = sheetName(month);

  // 3. Header identitas.
  ws.getCell("F2").value = profile.name ? `: ${profile.name}` : ": ";
  ws.getCell("F3").value = profile.npp ? `: ${profile.npp}` : ": ";
  ws.getCell("F4").value = profile.divisi ? `: ${profile.divisi}` : ": ";
  ws.getCell("F5").value = profile.departemen ? `: ${profile.departemen}` : ": ";
  ws.getCell("F6").value = profile.kelompok ? `: ${profile.kelompok}` : ": ";
  ws.getCell("F7").value = `: ${monthName(month)} ${year}`;

  // 4. Isi data harian.
  const counts: Record<string, number> = { H: 0, C: 0, I: 0, S: 0, L: 0 };
  const grayActivityRows = new Set<number>();
  for (let day = 1; day <= totalDays; day += 1) {
    const rowNumber = FIRST_DATA_ROW + day - 1;
    const row = ws.getRow(rowNumber);
    const entry = entryMap.get(
      dateKey(new Date(Date.UTC(year, month - 1, day)))
    );

    clearRowData(row);
    row.getCell(1).value = day;
    row.getCell(2).value = excelDateSerial(year, month, day);
    row.getCell(2).numFmt = "d-mmm-yy";

    const inFraction = timeToFraction(entry?.checkIn ?? null);
    const outFraction = timeToFraction(entry?.checkOut ?? null);
    row.getCell(3).value = inFraction;
    row.getCell(3).numFmt = "h:mm";
    row.getCell(4).value = outFraction;
    row.getCell(4).numFmt = "h:mm";

    if (inFraction !== null && outFraction !== null) {
      const result =
        outFraction - inFraction + (outFraction < inFraction ? 1 : 0);
      row.getCell(5).value = {
        formula: `IF(D${rowNumber}<C${rowNumber},D${rowNumber}-C${rowNumber}+1,D${rowNumber}-C${rowNumber})`,
        result,
      };
    } else {
      row.getCell(5).value = null;
    }
    row.getCell(5).numFmt = "h:mm";

    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    const isWeekend = weekday === 0 || weekday === 6;

    // Aturan status:
    // - Lembur (L) di hari kerja juga dihitung Hadir (H).
    // - Masuk di Sabtu/Minggu dihitung Lembur saja, bukan Hadir.
    const status = entry?.status?.toUpperCase() ?? "";
    const effectiveStatuses: string[] = [];
    if (status === "H" || status === "L") {
      if (isWeekend) {
        effectiveStatuses.push("L");
      } else if (status === "L") {
        effectiveStatuses.push("H", "L");
      } else {
        effectiveStatuses.push("H");
      }
    } else if (status && STATUS_COLUMN[status]) {
      effectiveStatuses.push(status);
    }
    for (const effectiveStatus of effectiveStatuses) {
      counts[effectiveStatus] = (counts[effectiveStatus] ?? 0) + 1;
      row.getCell(STATUS_COLUMN[effectiveStatus]).value = effectiveStatus;
    }

    // Nilai status kehadiran (F:J) rata tengah.
    for (let column = 6; column <= 10; column += 1) {
      const cell = row.getCell(column);
      cell.alignment = {
        ...(cell.alignment ?? {}),
        horizontal: "center",
        vertical: "middle",
      };
    }

    row.getCell(PROJECT_COLUMN).value = entry?.project ?? null; // K
    row.getCell(PROJECT_CODE_COLUMN).value = entry?.projectCode ?? null; // L
    row.getCell(AIP_COLUMN).value = entry?.aipFitur ?? null; // M
    row.getCell(APLIKASI_COLUMN).value =
      entry?.aplikasiTerdampak ?? null; // N
    row.getCell(ACTIVITY_COLUMN).value = entry?.activity ?? null; // O

    if (!entry?.activity) {
      if (isWeekend && effectiveStatuses.includes("L")) {
        row.getCell(ACTIVITY_COLUMN).value = "Lembur";
      } else if (weekday === 6) {
        row.getCell(ACTIVITY_COLUMN).value = "Sabtu";
      } else if (weekday === 0) {
        row.getCell(ACTIVITY_COLUMN).value = "Minggu";
      }
    }

    // Tinggi baris mengikuti panjang teks agar tidak terpotong.
    const lines = Math.max(
      estimateLines(entry?.activity, 46),
      estimateLines(entry?.aplikasiTerdampak, 18)
    );
    row.height = Math.max(14.4, lines * 14.4);

    // Hanya Sabtu/Minggu yang diberi latar abu-abu penuh satu baris.
    if (weekday === 0 || weekday === 6) {
      grayActivityRows.add(rowNumber);
    }
  }

  // 5. Baris rekap & tanda tangan.
  const summaryRow = findRowByText(ws, 5, "Jumlah") ?? lastDataRow + 1;
  const signRow = findRowByText(ws, 3, "Pemohon") ?? summaryRow + 3;

  // 6. Rebuild seluruh merged cell di area data dan tanda tangan (mengikuti
  //    layout file contoh: Kegiatan O:R, kolom Aplikasi Terdampak N terpisah).
  clearMergesFromRow(ws, FIRST_DATA_ROW);
  for (let row = FIRST_DATA_ROW; row <= lastDataRow; row += 1) {
    ws.mergeCells(`O${row}:R${row}`);
  }
  const signatureRanges = [
    `C${signRow}:G${signRow}`,
    `H${signRow}:K${signRow}`,
    `L${signRow}:M${signRow}`,
    `O${signRow}:Q${signRow}`,
  ];
  for (const range of signatureRanges) {
    ws.mergeCells(range);
  }
  const namesRow = signRow + 6;
  for (const range of [
    `C${namesRow}:G${namesRow}`,
    `H${namesRow}:K${namesRow}`,
    `L${namesRow}:M${namesRow}`,
    `O${namesRow}:Q${namesRow}`,
  ]) {
    ws.mergeCells(range);
  }

  // 6a. Area gambar tanda tangan digabung dan di-center: Pemohon C:G,
  //     Diperiksa H:K, Disetujui L:M (baris di antara judul dan nama).
  const signatureBodyTop = signRow + 1;
  const signatureBodyBottom = namesRow - 1;
  for (const range of [
    `C${signatureBodyTop}:G${signatureBodyBottom}`,
    `H${signatureBodyTop}:K${signatureBodyBottom}`,
    `L${signatureBodyTop}:M${signatureBodyBottom}`,
  ]) {
    ws.mergeCells(range);
    const master = ws.getCell(range.split(":")[0]);
    master.alignment = {
      ...(master.alignment ?? {}),
      horizontal: "center",
      vertical: "middle",
    };
  }

  // 6b. Rekap dan tanda tangan diisi terlebih dahulu; border diterapkan
  //     setelah semua nilai ada (lihat langkah 8a).

  // 7. Nilai rekap.
  ws.getCell(`E${summaryRow}`).value = "Jumlah";
  const summaryColumns: Array<[string, number]> = [
    ["H", 6],
    ["C", 7],
    ["I", 8],
    ["S", 9],
    ["L", 10],
  ];
  for (const [letter, column] of summaryColumns) {
    const columnLetter = String.fromCharCode(64 + column);
    ws.getRow(summaryRow).getCell(column).value = {
      formula: `COUNTIF(${columnLetter}${FIRST_DATA_ROW}:${columnLetter}${lastDataRow},"${letter}")`,
      result: counts[letter] ?? 0,
    };
  }

  // Label dan nilai rekap (E:J) rata tengah.
  for (let column = 5; column <= 10; column += 1) {
    const cell = ws.getRow(summaryRow).getCell(column);
    cell.alignment = {
      ...(cell.alignment ?? {}),
      horizontal: "center",
      vertical: "middle",
    };
  }

  // 8. Nama pada blok tanda tangan (diisi manual lewat Profil, tanpa default).
  const examinerName = profile.examinerName?.trim();
  const approverName = profile.approverName?.trim();
  ws.getRow(namesRow).getCell(3).value = profile.name
    ? `Nama : ${profile.name}`
    : "Nama :";
  ws.getRow(namesRow).getCell(8).value = examinerName
    ? `Nama : ${examinerName}`
    : "Nama :";
  ws.getRow(namesRow).getCell(12).value = approverName
    ? `Nama : ${approverName}`
    : "Nama :";

  // 8a. Bersihkan border seluruh area cetak, lalu terapkan border penuh
  //     hanya pada bagian yang diminta.
  clearBorders(ws, 10, namesRow, 1, ACTIVITY_END_COLUMN);

  // Header dan baris tanggal yang berisi data: border penuh A:R.
  for (let row = 10; row <= lastDataRow; row += 1) {
    if (rowHasValue(ws, row, 1, ACTIVITY_END_COLUMN)) {
      borderRange(ws, row, row, 1, ACTIVITY_END_COLUMN);
    }
  }

  // Baris Jumlah: hanya kolom status kehadiran (F:J).
  borderRange(ws, summaryRow, summaryRow, 6, 10);

  // Tanda tangan: hanya kolom Pemohon (C:G), Diperiksa (H:K), dan
  // Disetujui (L:M).
  borderRange(ws, signRow, namesRow, 3, 13);

  // 8b. Beri latar abu-abu penuh satu baris (A:R) pada Sabtu/Minggu.
  for (const rowNumber of grayActivityRows) {
    const row = ws.getRow(rowNumber);
    for (let col = 1; col <= ACTIVITY_END_COLUMN; col += 1) {
      row.getCell(col).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: GRAY_FILL },
      };
    }
  }

  // 8c. Tempel tanda tangan pengguna (cukup diunggah sekali di profil).
  applySignature(workbook, ws, profile.signatureImage);

  // 8d. Pengaturan cetak mengikuti file contoh (A4 landscape, 1 halaman lebar).
  ws.pageSetup.printArea = `A1:R${namesRow}`;
  ws.pageSetup.printTitlesRow = "10:11";
  ws.pageSetup.orientation = "landscape";
  ws.pageSetup.paperSize = 9;
  ws.pageSetup.fitToWidth = 1;
  ws.pageSetup.fitToHeight = 0;
  ws.pageSetup.scale = 55;
  ws.views = ws.views.map((view) => ({
    ...view,
    activeCell: "A1",
    zoomScale: 55,
    zoomScaleNormal: 55,
  }));

  // 9. Pastikan Excel menghitung ulang saat dibuka.
  const calc = workbook as unknown as {
    calcProperties?: { fullCalcOnLoad?: boolean };
  };
  if (calc.calcProperties) calc.calcProperties.fullCalcOnLoad = true;

  const output = await workbook.xlsx.writeBuffer();
  return Buffer.from(output);
}

function monthName(month: number): string {
  const names = [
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
  return names[month - 1];
}
