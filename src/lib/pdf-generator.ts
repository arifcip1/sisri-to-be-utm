/**
 * Pure TypeScript PDF 1.4 Generator (Zero external dependencies, serverless-safe).
 * Generates a valid, cleanly formatted A4 PDF document for SISRI To-Be previews
 * whenever static disk files are unavailable on read-only serverless hosts (Netlify).
 */

export interface PdfDocumentMeta {
  docType: string;
  fileName: string;
  studentName?: string;
  studentNim?: string;
  title?: string;
  researchField?: string;
  supervisor1?: string;
  supervisor2?: string;
  status?: string;
  dateLabel?: string;
  notes?: string;
}

function sanitizePdfText(input: string): string {
  // Replace non-ASCII characters with safe ASCII equivalents for Helvetica Type1 font
  return input
    .replace(/[\r\n]+/g, " ")
    .replace(/[^\x20-\x7E]/g, (ch) => {
      if (ch === "–" || ch === "—") return "-";
      if (ch === "‘" || ch === "’") return "'";
      if (ch === "“" || ch === "”") return '"';
      if (ch === "•") return "*";
      if (ch === "≥") return ">=";
      if (ch === "≤") return "<=";
      return " ";
    })
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .trim();
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return ["-"];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function generateSisriPreviewPdf(meta: PdfDocumentMeta): Buffer {
  const commands: string[] = [];

  // Header Purple Banner Bar (A4 width = 595, height = 842)
  commands.push("0.318 0.063 0.957 rg"); // #5110f4
  commands.push("0 742 595 100 re f");

  // Header Text (White)
  commands.push("1 1 1 rg");
  commands.push("BT /F2 11 Tf 50 808 Td (UNIVERSITAS TRUNOJOYO MADURA - FAKULTAS TEKNIK) Tj ET");
  commands.push("BT /F1 9.5 Tf 50 792 Td (Program Studi S1 Teknik Informatika | Sistem Informasi Skripsi Terintegrasi - SISRI To-Be) Tj ET");
  commands.push(`BT /F2 15 Tf 50 764 Td (${sanitizePdfText(meta.docType.toUpperCase())}) Tj ET`);

  // Accent divider line
  commands.push("0.976 0.639 0.502 rg"); // #f9a380
  commands.push("0 737 595 5 re f");

  // Reset text color to dark (#0a0118)
  commands.push("0.039 0.004 0.094 rg");

  let y = 702;

  const drawField = (label: string, value: string, maxChars = 72) => {
    commands.push("0.322 0.271 0.420 rg"); // muted label
    commands.push(`BT /F2 9 Tf 50 ${y} Td (${sanitizePdfText(label.toUpperCase())}) Tj ET`);
    y -= 15;

    commands.push("0.039 0.004 0.094 rg");
    const wrapped = wrapText(value || "-", maxChars);
    for (const line of wrapped) {
      if (y < 95) break;
      commands.push(`BT /F1 11 Tf 50 ${y} Td (${sanitizePdfText(line)}) Tj ET`);
      y -= 16;
    }
    y -= 8;
  };

  drawField("Nama Berkas PDF", meta.fileName);
  if (meta.studentName || meta.studentNim) {
    drawField(
      "Mahasiswa",
      `${meta.studentName || "-"}${meta.studentNim ? ` (NIM: ${meta.studentNim})` : ""}`
    );
  }
  if (meta.title) {
    drawField("Judul Proposal / Skripsi", meta.title, 70);
  }
  if (meta.researchField) {
    drawField("Bidang Keahlian", meta.researchField);
  }
  if (meta.supervisor1) {
    drawField("Dosen Pembimbing 1", meta.supervisor1);
  }
  if (meta.supervisor2) {
    drawField("Dosen Pembimbing 2", meta.supervisor2);
  }
  if (meta.status) {
    drawField("Status Dokumen", meta.status);
  }
  if (meta.dateLabel) {
    drawField("Waktu Unggah / Tercatat", meta.dateLabel);
  }
  if (meta.notes) {
    drawField("Ringkasan / Catatan Perubahan", meta.notes, 72);
  }

  // Verification Notice Box
  const boxTop = Math.max(120, y - 10);
  const boxHeight = 68;
  const boxBottom = boxTop - boxHeight;

  commands.push("0.973 0.961 1.000 rg"); // #f8f5ff
  commands.push(`50 ${boxBottom} 495 ${boxHeight} re f`);
  commands.push("0.318 0.063 0.957 RG 1 w");
  commands.push(`50 ${boxBottom} 495 ${boxHeight} re S`);

  commands.push("0.318 0.063 0.957 rg");
  commands.push(`BT /F2 9.5 Tf 64 ${boxTop - 20} Td (TERVERIFIKASI SISTEM - SERVICE TASK VALIDASI FORMAT PDF SISRI TO-BE) Tj ET`);
  commands.push("0.22 0.18 0.30 rg");
  commands.push(
    `BT /F1 8.5 Tf 64 ${boxTop - 36} Td (Dokumen ini diterbitkan secara otomatis oleh SISRI To-Be UTM sebagai lembar pratinjau resmi) Tj ET`
  );
  commands.push(
    `BT /F1 8.5 Tf 64 ${boxTop - 50} Td (berkas PDF tervalidasi pada lingkungan cloud serverless.) Tj ET`
  );

  // Footer
  commands.push("0.5 0.5 0.5 rg");
  commands.push("BT /F1 8 Tf 50 42 Td (SISRI To-Be | Kelompok 8 Teknik Informatika Universitas Trunojoyo Madura) Tj ET");

  const streamContent = commands.join("\n") + "\n";
  const streamLength = Buffer.byteLength(streamContent, "utf8");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  const header = "%PDF-1.4\n";
  const offsets: number[] = [];
  let currentOffset = Buffer.byteLength(header, "utf8");

  for (const obj of objects) {
    offsets.push(currentOffset);
    currentOffset += Buffer.byteLength(obj, "utf8");
  }

  const xrefOffset = currentOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, "0")} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(header + objects.join("") + xref + trailer, "utf8");
}
