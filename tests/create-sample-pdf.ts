import { writeFile } from "node:fs/promises";
import path from "node:path";

function createPdf(pages: string[]): Buffer {
  const objects: string[] = [];
  const pageObjectNumbers: number[] = [];
  let nextId = 3;

  pages.forEach((text) => {
    const pageId = nextId++;
    const contentId = nextId++;
    const fontId = nextId++;
    pageObjectNumbers.push(pageId);

    const escaped = text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const stream = `BT /F1 12 Tf 40 100 Td (${escaped}) Tj ET`;

    objects.push(
      `${pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 400 200] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >> endobj`,
    );
    objects.push(
      `${contentId} 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
    );
    objects.push(
      `${fontId} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj`,
    );
  });

  const kids = pageObjectNumbers.map((id) => `${id} 0 R`).join(" ");
  const header = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    `2 0 obj << /Type /Pages /Kids [${kids}] /Count ${pages.length} >> endobj`,
    ...objects,
  ];

  let body = "%PDF-1.4\n";
  const offsets = [0];

  for (const object of header) {
    offsets.push(Buffer.byteLength(body, "utf8"));
    body += `${object}\n`;
  }

  const xrefStart = Buffer.byteLength(body, "utf8");
  body += `xref\n0 ${header.length + 1}\n`;
  body += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i += 1) {
    body += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer << /Size ${header.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(body, "utf8");
}

async function main() {
  const output = path.resolve("tests/fixtures/sample.pdf");
  await writeFile(
    output,
    createPdf([
      "Page one describes PostgreSQL document metadata.",
      "Page two describes pgvector similarity search.",
    ]),
  );
  console.log(`Wrote ${output}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
