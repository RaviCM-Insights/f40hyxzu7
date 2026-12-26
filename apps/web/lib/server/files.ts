import zlib from "node:zlib";

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZip(entries: { name: string; data: Buffer | string }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuffer = Buffer.from(entry.name, "utf8");
    const raw = typeof entry.data === "string" ? Buffer.from(entry.data, "utf8") : entry.data;
    const compressed = zlib.deflateRawSync(raw);
    const crc = crc32(raw);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuffer.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuffer, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuffer.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuffer);
    offset += localHeader.length + nameBuffer.length + compressed.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralDirectory.length, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirectory, endRecord]);
}

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export interface DocxSection {
  heading: string;
  paragraphs: string[];
}

export interface DocxTable {
  heading: string;
  columns: string[];
  rows: string[][];
}

export interface DocxPayload {
  title: string;
  subtitle?: string;
  introduction?: string;
  sections: DocxSection[];
  tables?: DocxTable[];
  conclusion?: string;
}

function docxParagraph(text: string, bold = false, sizeHalfPoints = 22): string {
  const rPr = bold
    ? `<w:rPr><w:b/><w:sz w:val="${sizeHalfPoints}"/></w:rPr>`
    : `<w:rPr><w:sz w:val="${sizeHalfPoints}"/></w:rPr>`;
  return `<w:p><w:r>${rPr}<w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r></w:p>`;
}

export function buildDocx(payload: DocxPayload): Buffer {
  const bodyParts: string[] = [];
  bodyParts.push(docxParagraph(payload.title, true, 40));
  if (payload.subtitle) bodyParts.push(docxParagraph(payload.subtitle, false, 26));
  if (payload.introduction) bodyParts.push(docxParagraph(payload.introduction, false, 22));

  for (const section of payload.sections) {
    bodyParts.push(docxParagraph(section.heading, true, 30));
    for (const para of section.paragraphs) {
      bodyParts.push(docxParagraph(para, false, 22));
    }
  }

  for (const table of payload.tables ?? []) {
    bodyParts.push(docxParagraph(table.heading, true, 26));
    const headerCells = table.columns
      .map((col) => `<w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${xmlEscape(col)}</w:t></w:r></w:p></w:tc>`)
      .join("");
    const dataRows = table.rows
      .map(
        (row) =>
          `<w:tr>${row
            .map((cell) => `<w:tc><w:p><w:r><w:t xml:space="preserve">${xmlEscape(cell)}</w:t></w:r></w:p></w:tc>`)
            .join("")}</w:tr>`,
      )
      .join("");
    bodyParts.push(`<w:tbl><w:tr>${headerCells}</w:tr>${dataRows}</w:tbl>`);
  }

  if (payload.conclusion) {
    bodyParts.push(docxParagraph("Conclusion", true, 30));
    bodyParts.push(docxParagraph(payload.conclusion, false, 22));
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join("\n    ")}
    <w:sectPr/>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  return buildZip([
    { name: "[Content_Types].xml", data: contentTypesXml },
    { name: "_rels/.rels", data: relsXml },
    { name: "word/document.xml", data: documentXml },
  ]);
}

export interface XlsxSheet {
  name: string;
  description?: string;
  columns: string[];
  rows: (string | number | boolean | null)[][];
}

export interface XlsxPayload {
  title: string;
  description?: string;
  sheets: XlsxSheet[];
  notes?: string[];
}

function columnRef(index: number): string {
  let n = index + 1;
  let ref = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    ref = String.fromCharCode(65 + rem) + ref;
    n = Math.floor((n - 1) / 26);
  }
  return ref;
}

function buildSheetXml(rows: (string | number | boolean | null)[][]): string {
  const rowXml = rows
    .map((row, rIdx) => {
      const cells = row
        .map((val, cIdx) => {
          const ref = `${columnRef(cIdx)}${rIdx + 1}`;
          if (val === null || val === undefined) return "";
          if (typeof val === "number" && Number.isFinite(val)) {
            return `<c r="${ref}"><v>${val}</v></c>`;
          }
          if (typeof val === "boolean") {
            return `<c r="${ref}" t="b"><v>${val ? 1 : 0}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(val))}</t></is></c>`;
        })
        .filter(Boolean)
        .join("");
      return `<row r="${rIdx + 1}">${cells}</row>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${rowXml}</sheetData>
</worksheet>`;
}

export function buildXlsx(payload: XlsxPayload): Buffer {
  const allSheets: { name: string; rows: (string | number | boolean | null)[][] }[] = [
    {
      name: "Overview",
      rows: [
        ["Workbook", payload.title],
        ["Description", payload.description ?? ""],
        ["Worksheets", payload.sheets.length],
      ],
    },
    ...payload.sheets.map((sheet) => ({
      name: sheet.name.replace(/[\\/*?:[\]]/g, "-").slice(0, 31) || "Sheet",
      rows: [sheet.columns, ...sheet.rows],
    })),
    {
      name: "Notes",
      rows: [
        ["Notes and assumptions"],
        ...(payload.notes?.length ? payload.notes.map((n) => [n]) : [["No additional assumptions were supplied."]]),
      ],
    },
  ];

  const entries: { name: string; data: string }[] = [];
  const sheetTypes: string[] = [];
  const sheetRefs: string[] = [];
  const sheetRels: string[] = [];

  allSheets.forEach((sheet, idx) => {
    const id = idx + 1;
    const filename = `sheet${id}.xml`;
    entries.push({ name: `xl/worksheets/${filename}`, data: buildSheetXml(sheet.rows) });
    sheetTypes.push(
      `<Override PartName="/xl/worksheets/${filename}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    );
    sheetRefs.push(`<sheet name="${xmlEscape(sheet.name)}" sheetId="${id}" r:id="rId${id}"/>`);
    sheetRels.push(
      `<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/${filename}"/>`,
    );
  });

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  ${sheetTypes.join("\n  ")}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheetRefs.join("")}</sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheetRels.join("\n  ")}
</Relationships>`;

  entries.push(
    { name: "[Content_Types].xml", data: contentTypesXml },
    { name: "_rels/.rels", data: rootRelsXml },
    { name: "xl/workbook.xml", data: workbookXml },
    { name: "xl/_rels/workbook.xml.rels", data: workbookRelsXml },
  );

  return buildZip(entries);
}

export function buildWavAudio(durationMs = 700): Buffer {
  const sampleRate = 16000;
  const numSamples = Math.floor((sampleRate * durationMs) / 1000);
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.sin(Math.PI * (i / numSamples));
    const sample = Math.sin(2 * Math.PI * 440 * t) * 0.15 * envelope;
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  return buffer;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

export function buildPreviewPng(prompt: string, width = 512, height = 512): Buffer {
  let seed = 0;
  for (let i = 0; i < prompt.length; i += 1) {
    seed = (seed * 31 + prompt.charCodeAt(i)) >>> 0;
  }
  const r1 = 45 + (seed % 90);
  const g1 = 55 + ((seed >> 4) % 90);
  const b1 = 130 + ((seed >> 8) % 100);
  const r2 = 120 + ((seed >> 12) % 110);
  const g2 = 90 + ((seed >> 16) % 110);
  const b2 = 180 + ((seed >> 20) % 70);

  const rowStride = width * 4 + 1;
  const raw = Buffer.alloc(rowStride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * rowStride;
    raw[rowStart] = 0;
    const ty = y / height;
    for (let x = 0; x < width; x += 1) {
      const tx = x / width;
      const dx = tx - 0.5;
      const dy = ty - 0.45;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const glow = Math.max(0, 1 - dist * 2.1);
      const blend = (tx + ty) * 0.5;
      const r = Math.min(255, Math.round(r1 * (1 - blend) + r2 * blend + glow * 95));
      const g = Math.min(255, Math.round(g1 * (1 - blend) + g2 * blend + glow * 85));
      const b = Math.min(255, Math.round(b1 * (1 - blend) + b2 * blend + glow * 65));
      const offset = rowStart + 1 + x * 4;
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
      raw[offset + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlib.deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}
