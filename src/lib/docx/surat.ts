import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { MONTH_NAMES_ID } from "@/lib/dates";
import { getHoliday } from "@/lib/holidays";

export type SuratProfile = {
  name: string;
  npp?: string | null;
  divisi?: string | null;
  departemen?: string | null;
  kelompok?: string | null;
  examinerName?: string | null;
  approverName?: string | null;
  signatureImage?: string | null;
};

export type SuratEntry = {
  date: Date | string;
  checkIn?: string | null;
  checkOut?: string | null;
  status?: string | null;
};

export type SuratInput = {
  profile: SuratProfile;
  month: number;
  year: number;
  entries: SuratEntry[];
};

const STATUS_LABEL: Record<string, string> = {
  H: "Hadir",
  L: "Lembur",
  C: "Cuti",
  I: "Izin",
  S: "Sakit",
};

function isNonWorkingDate(date: Date): boolean {
  const weekday = date.getUTCDay();
  if (weekday === 0 || weekday === 6) return true;
  return Boolean(getHoliday(date.toISOString().slice(0, 10)));
}

/**
 * Lembur pada hari kerja (mis. pulang pukul 21.30 atau lebih) tetap ditulis
 * "Hadir" pada surat. Lembur di akhir pekan/hari libur tetap "Lembur".
 */
function statusLabel(status: string | null | undefined, date: Date): string {
  const code = status?.toUpperCase();
  if (!code) return "";
  if (code === "L" && !isNonWorkingDate(date)) return "Hadir";
  return STATUS_LABEL[code] ?? "";
}

const SIGNATURE_BOX_WIDTH = 805543;
const SIGNATURE_BOX_HEIGHT = 685863;
const EMU_PER_PIXEL = 9525;

function templatePath(): string {
  return path.join(
    process.cwd(),
    "docs",
    "template",
    "surat-pernyataan.docx"
  );
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function toUtcDate(value: Date | string): Date {
  if (value instanceof Date) return value;
  return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
}

function formatTanggal(date: Date): string {
  return `${date.getUTCDate()} ${MONTH_NAMES_ID[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function formatHari(date: Date): string {
  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    timeZone: "UTC",
  });
}

type SignatureImage = {
  buffer: Buffer;
  extension: "png" | "jpeg";
};

function parseSignature(dataUrl: string): SignatureImage | null {
  const match = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  return {
    buffer: Buffer.from(match[2], "base64"),
    extension: match[1].toLowerCase() === "png" ? "png" : "jpeg",
  };
}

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
 * Menyesuaikan ukuran & posisi gambar tanda tangan agar rasio aslinya terjaga
 * dan tetap berada di tengah kotak tanda tangan pada template.
 */
function fitSignatureDrawing(drawing: string, image: SignatureImage): string {
  const size = imageSize(image.buffer, image.extension);
  let cx = SIGNATURE_BOX_WIDTH;
  let cy = SIGNATURE_BOX_HEIGHT;

  if (size) {
    const scale = Math.min(
      SIGNATURE_BOX_WIDTH / (size.width * EMU_PER_PIXEL),
      SIGNATURE_BOX_HEIGHT / (size.height * EMU_PER_PIXEL)
    );
    cx = Math.max(1, Math.round(size.width * EMU_PER_PIXEL * scale));
    cy = Math.max(1, Math.round(size.height * EMU_PER_PIXEL * scale));
  }

  const dx = Math.round((SIGNATURE_BOX_WIDTH - cx) / 2);
  const dy = Math.round((SIGNATURE_BOX_HEIGHT - cy) / 2);

  return drawing
    .replace(/cx="805543"/g, `cx="${cx}"`)
    .replace(/cy="685863"/g, `cy="${cy}"`)
    .replace(
      /<wp:posOffset>4305209<\/wp:posOffset>/,
      `<wp:posOffset>${4305209 + dx}</wp:posOffset>`
    )
    .replace(
      /<wp:posOffset>71483<\/wp:posOffset>/,
      `<wp:posOffset>${71483 + dy}</wp:posOffset>`
    );
}

function replaceSignature(
  xml: string,
  image: SignatureImage | null
): string {
  const drawingMatch = xml.match(/<w:drawing>[\s\S]*?<\/w:drawing>/);
  if (!drawingMatch) return xml;
  if (!image) {
    return xml.replace(drawingMatch[0], "");
  }
  return xml.replace(drawingMatch[0], fitSignatureDrawing(drawingMatch[0], image));
}

function suratEntries(entries: SuratEntry[]): SuratEntry[] {
  return entries
    .filter(
      (entry) =>
        Boolean(entry.status) || Boolean(entry.checkIn) || Boolean(entry.checkOut)
    )
    .slice()
    .sort((a, b) => toUtcDate(a.date).getTime() - toUtcDate(b.date).getTime());
}

function fillRow(template: string, entry: SuratEntry): string {
  const date = toUtcDate(entry.date);
  const values: Record<string, string> = {
    tanggal: escapeXml(formatTanggal(date)),
    hari: escapeXml(formatHari(date)),
    datang: escapeXml(entry.checkIn ?? ""),
    pulang: escapeXml(entry.checkOut ?? ""),
    keterangan: escapeXml(statusLabel(entry.status, date)),
  };
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => values[key] ?? "");
}

export async function generateSurat(input: SuratInput): Promise<Buffer> {
  const buffer = await fs.readFile(templatePath());
  const zip = await JSZip.loadAsync(buffer);
  const documentFile = zip.file("word/document.xml");
  if (!documentFile) throw new Error("Template surat tidak valid");
  let xml = await documentFile.async("string");

  const rows = suratEntries(input.entries);
  const rowTemplate = (xml.match(/<w:tr>[\s\S]*?<\/w:tr>/g) ?? []).find(
    (row) => row.includes("{{tanggal}}")
  );
  if (rowTemplate) {
    const expanded = rows.map((entry) => fillRow(rowTemplate, entry)).join("");
    xml = xml.replace(rowTemplate, () => expanded);
  }

  const tokens: Record<string, string> = {
    divisi: escapeXml(input.profile.divisi ?? ""),
    nama: escapeXml(input.profile.name),
    npp: escapeXml(input.profile.npp ?? ""),
    departemen: escapeXml(input.profile.departemen ?? ""),
    kelompok: escapeXml(input.profile.kelompok ?? ""),
    examiner: escapeXml(input.profile.examinerName ?? ""),
    pemohon: escapeXml(input.profile.name),
    approver: escapeXml(input.profile.approverName ?? ""),
  };
  xml = xml.replace(/\{\{(\w+)\}\}/g, (_, key: string) => tokens[key] ?? "");

  const signature = input.profile.signatureImage
    ? parseSignature(input.profile.signatureImage)
    : null;
  xml = replaceSignature(xml, signature);

  zip.file("word/document.xml", xml);

  if (signature) {
    const mediaName = `word/media/image1.${signature.extension}`;
    zip.file(mediaName, signature.buffer);
    if (signature.extension !== "png" && zip.file("word/media/image1.png")) {
      zip.remove("word/media/image1.png");
    }
    const relsFile = zip.file("word/_rels/document.xml.rels");
    if (relsFile) {
      const rels = (await relsFile.async("string")).replace(
        /Target="media\/image1\.png"/,
        `Target="media/${path.basename(mediaName)}"`
      );
      zip.file("word/_rels/document.xml.rels", rels);
    }
    if (signature.extension === "jpeg") {
      const typesFile = zip.file("[Content_Types].xml");
      if (typesFile) {
        let types = await typesFile.async("string");
        if (!types.includes('Extension="jpeg"')) {
          types = types.replace(
            "<Default ",
            '<Default Extension="jpeg" ContentType="image/jpeg"/><Default '
          );
        }
        zip.file("[Content_Types].xml", types);
      }
    }
  }

  return zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
  }) as Promise<Buffer>;
}
