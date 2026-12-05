const fs = require("node:fs");
const path = require("node:path");
const JSZip = require("jszip");

const SRC = path.join(
  "Example-document",
  "Surat Pernyataan Kehadiran OS BNI - Hadi Prasetyo.docx"
);
const OUT = path.join("docs", "template", "surat-pernyataan.docx");

// 1x1 transparan: placeholder tanda tangan agar bisa diganti saat generate.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

const SPACING = '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>';

function paragraph(text, extra = "") {
  const pPr = extra ? `<w:pPr>${SPACING}${extra}</w:pPr>` : `<w:pPr>${SPACING}</w:pPr>`;
  return `<w:p>${pPr}<w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;
}

function blank(extra = "") {
  return `<w:p><w:pPr>${SPACING}${extra}</w:pPr></w:p>`;
}

function identity(label, token) {
  return `<w:p><w:pPr>${SPACING}<w:tabs><w:tab w:val="left" w:pos="1440"/></w:tabs></w:pPr><w:r><w:t>${label}</w:t></w:r><w:r><w:tab/><w:t xml:space="preserve">: ${token}</w:t></w:r></w:p>`;
}

function cell(width, text, bold) {
  const run = bold
    ? `<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${text}</w:t></w:r>`
    : `<w:r><w:t xml:space="preserve">${text}</w:t></w:r>`;
  return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr>${SPACING}<w:jc w:val="center"/><w:rPr>${bold ? "<w:b/>" : ""}</w:rPr></w:pPr>${run}</w:p></w:tc>`;
}

function tableRow(cells, bold, header) {
  const trPr = `<w:trPr><w:trHeight w:val="${header ? "365" : "407"}"/><w:jc w:val="center"/>${header ? "<w:tblHeader/>" : ""}</w:trPr>`;
  return `<w:tr>${trPr}${cells.join("")}</w:tr>`;
}

function buildTable() {
  const widths = [2126, 1130, 1417, 1564, 3114];
  const header = ["Tanggal", "Hari", "Jam Datang", "Jam Pulang", "Keterangan"];
  const tokens = ["{{tanggal}}", "{{hari}}", "{{datang}}", "{{pulang}}", "{{keterangan}}"];

  const headerRow = tableRow(
    header.map((text, index) => cell(widths[index], text, true)),
    true,
    true
  );
  const dataRow = tableRow(
    tokens.map((text, index) => cell(widths[index], text, false)),
    false,
    false
  );

  return `<w:tbl><w:tblPr><w:tblW w:w="9351" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/></w:tblBorders><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid><w:gridCol w:w="2126"/><w:gridCol w:w="1130"/><w:gridCol w:w="1417"/><w:gridCol w:w="1564"/><w:gridCol w:w="3114"/></w:tblGrid>${headerRow}${dataRow}</w:tbl>`;
}

function buildDrawing() {
  return `<w:p><w:pPr>${SPACING}</w:pPr><w:r><w:rPr><w:noProof/></w:rPr><w:drawing><wp:anchor distT="0" distB="0" distL="114300" distR="114300" simplePos="0" relativeHeight="251658240" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>4830000</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>71483</wp:posOffset></wp:positionV><wp:extent cx="805543" cy="685863"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="459921738" name="Picture 1"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="459921738" name="Picture 459921738"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId5" cstate="print"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="805543" cy="685863"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r></w:p>`;
}

function buildBody() {
  return `<w:body>
${paragraph("PT. BANK NEGARA INDONESIA (Persero) Tbk")}
${paragraph("DIVISI {{divisi}}")}
${blank()}
${blank()}
${blank()}
${paragraph(
    "SURAT PERNYATAAN KEHADIRAN",
    '<w:jc w:val="center"/><w:rPr><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/><w:u w:val="single"/></w:rPr>'
  ).replace("<w:r>", "<w:r><w:rPr><w:b/><w:sz w:val=\"24\"/><w:szCs w:val=\"24\"/><w:u w:val=\"single\"/></w:rPr>")}
${blank('<w:jc w:val="center"/>')}
${blank('<w:jc w:val="center"/>')}
${paragraph("Yang Bertanda tangan di bawah ini menerangkan bahwa :")}
${identity("Nama", "{{nama}}")}
${identity("NPP BNI", "{{npp}}")}
${identity("Departemen", "{{departemen}}")}
${identity("Kelompok", "{{kelompok}}")}
${blank()}
${buildTable()}
${blank()}
${paragraph(
    "Sehubungan dengan hal tersebut, mohon dapat diperhitungkan aktivitas saya pada hari itu sebagai kehadiran.",
    '<w:jc w:val="both"/>'
  )}
${blank()}
${paragraph(
    "Demikian harap maklum. Atas perhatiannya saya ucapkan terima kasih.",
    '<w:jc w:val="both"/>'
  )}
${blank()}
${blank()}
<w:p><w:pPr>${SPACING}<w:tabs><w:tab w:val="right" w:pos="9351"/></w:tabs></w:pPr><w:r><w:t>Saksi:</w:t></w:r><w:r><w:tab/><w:t>Hormat Saya,</w:t></w:r></w:p>
${buildDrawing()}
${blank()}
${blank()}
${blank()}
${blank()}
<w:p><w:pPr>${SPACING}<w:tabs><w:tab w:val="right" w:pos="9351"/></w:tabs></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">( {{examiner}} )</w:t></w:r><w:r><w:tab/><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">( {{pemohon}} )</w:t></w:r></w:p>
<w:p><w:pPr>${SPACING}</w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">    Team Leader</w:t></w:r></w:p>
${blank()}
${blank()}
${blank()}
${paragraph("Menyetujui:", '<w:jc w:val="center"/>')}
${blank('<w:jc w:val="center"/>')}
${blank('<w:jc w:val="center"/>')}
${blank('<w:jc w:val="center"/>')}
${blank('<w:jc w:val="center"/>')}
${blank('<w:jc w:val="center"/>')}
<w:p><w:pPr>${SPACING}<w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">( {{approver}} )</w:t></w:r><w:r><w:br/></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>Dept Head</w:t></w:r></w:p>
${blank()}
${blank()}
${blank()}
<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/><w:cols w:space="708"/><w:docGrid w:linePitch="360"/></w:sectPr></w:body>`;
}

async function main() {
  const zip = await JSZip.loadAsync(fs.readFileSync(SRC));
  const original = await zip.file("word/document.xml").async("string");
  const openTag = original.slice(0, original.indexOf("<w:body>"));
  const documentXml = `${openTag}${buildBody()}</w:document>`;

  zip.file("word/document.xml", documentXml);
  zip.file("word/media/image1.png", TINY_PNG);
  zip.file(
    "word/_rels/document.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/webSettings" Target="webSettings.xml"/><Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.png"/><Relationship Id="rId6" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/><Relationship Id="rId7" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/></Relationships>`
  );

  // Hapus metadata pribadi dari file contoh.
  zip.file(
    "docProps/core.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Surat Pernyataan Kehadiran</dc:title><dc:creator>Timesheet App</dc:creator><cp:lastModifiedBy>Timesheet App</cp:lastModifiedBy><cp:revision>1</cp:revision><dcterms:created xsi:type="dcterms:W3CDTF">2026-01-01T00:00:00Z</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">2026-01-01T00:00:00Z</dcterms:modified></cp:coreProperties>`
  );
  zip.file(
    "docProps/app.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Template>Normal.dotm</Template><Application>Microsoft Office Word</Application><DocSecurity>0</DocSecurity><ScaleCrop>false</ScaleCrop><Company>PT. BANK NEGARA INDONESIA (Persero) Tbk</Company><LinksUpToDate>false</LinksUpToDate><SharedDoc>false</SharedDoc><HyperlinksChanged>false</HyperlinksChanged><AppVersion>16.0000</AppVersion></Properties>`
  );

  const buffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
  });
  fs.writeFileSync(OUT, buffer);
  console.log("Template surat ditulis:", OUT, buffer.length, "bytes");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
