const ExcelJS = require("exceljs");
const fs = require("node:fs");
const path = require("node:path");

const SRC = path.join("Example-document", "Timesheet_Absen_Isni_November_2026.xlsx");
const OUT = path.join("docs", "template", "sdd.xlsx");

// 1x1 transparan: placeholder tanda tangan agar bisa diganti saat generate.
const TINY_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const FIRST_DATA_ROW = 12;
const LAST_DATA_ROW = 41;

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(SRC);
  const ws = wb.worksheets[0];

  // Kosongkan data contoh, pertahankan seluruh gaya/format.
  for (let row = FIRST_DATA_ROW; row <= LAST_DATA_ROW; row += 1) {
    try {
      ws.unMergeCells(`O${row}:R${row}`);
    } catch {
      // ignore
    }
    const target = ws.getRow(row);
    for (let col = 1; col <= 18; col += 1) {
      target.getCell(col).value = null;
    }
    target.height = 15.75;
    ws.mergeCells(`O${row}:R${row}`);
  }

  // Kosongkan identitas & nama pada blok tanda tangan.
  for (const address of ["F2", "F3", "F4", "F5", "F6", "F7"]) {
    ws.getCell(address).value = ": ";
  }
  for (const address of ["C50", "C51", "H51", "L51"]) {
    ws.getCell(address).value = null;
  }
  for (const address of ["F42", "G42", "H42", "I42", "J42"]) {
    ws.getCell(address).value = null;
  }

  ws.name = "JUNI";

  // Placeholder tanda tangan di kotak Pemohon (C46:G50).
  const imageId = wb.addImage({ base64: TINY_PNG, extension: "png" });
  ws.addImage(imageId, {
    tl: { col: 2, row: 45 },
    br: { col: 7, row: 49 },
  });

  // Pengaturan cetak mengikuti file contoh.
  ws.pageSetup.printArea = `A1:R${51}`;
  ws.pageSetup.printTitlesRow = "10:11";
  ws.pageSetup.scale = 55;
  ws.pageSetup.fitToWidth = 1;
  ws.pageSetup.fitToHeight = 0;
  ws.pageSetup.orientation = "landscape";
  ws.pageSetup.paperSize = 9;

  ws.views = [
    {
      ...(ws.views[0] ?? {}),
      activeCell: "A1",
      zoomScale: 55,
      zoomScaleNormal: 55,
    },
  ];

  const buffer = await wb.xlsx.writeBuffer();
  fs.writeFileSync(OUT, buffer);
  console.log("Template baru ditulis:", OUT, buffer.length, "bytes");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
