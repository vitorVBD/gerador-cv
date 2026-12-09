import { createRequire } from "node:module";

const MAX_PDF_BYTES = 5 * 1024 * 1024;

type PdfParser = (
  dataBuffer: Buffer,
  options?: { version?: "v2.0.550" },
) => Promise<{ text: string }>;

const require = createRequire(import.meta.url);
const parsePdf = require("pdf-parse/lib/pdf-parse.js") as PdfParser;

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Envie o PDF no campo file." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Selecione um arquivo PDF." }, { status: 400 });
  }

  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    return Response.json({ error: "O arquivo precisa ser um PDF." }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_PDF_BYTES) {
    return Response.json({ error: "O PDF deve ter no máximo 5 MB." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const header = buffer.subarray(0, 1024).toString("latin1");
  if (!header.includes("%PDF-")) {
    return Response.json({ error: "O arquivo enviado não é um PDF válido." }, { status: 400 });
  }

  try {
    // pdf-parse 1.1.1 defaults to PDF.js 1.10, which rejects xref streams used by PDFs atuais.
const parsed = await parsePdf(buffer, { version: "v2.0.550" });
    const text = parsed.text.trim();
    if (!text) {
      return Response.json(
        { error: "Não foi possível extrair texto deste PDF. Ele pode ser apenas imagem." },
        { status: 422 },
      );
    }

    return Response.json({ text }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Falha ao ler o PDF.");
    return Response.json(
      { error: "Não foi possível ler este PDF. Tente outro arquivo." },
      { status: 422 },
    );
  }
}
