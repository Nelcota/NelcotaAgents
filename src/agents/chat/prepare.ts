import { type Attachment, MAX_DOCUMENT, MAX_PHOTO, MAX_PREVIEW } from "../attachment";

const MAX_FILE_BYTES = 25_000_000;
const MAX_PAGES = 200;
const PHOTO_SIDES = [1568, 1200, 900];
const PREVIEW_SIDE = 160;
const textTypes = /\.(txt|md|csv|json)$/i;

export const documentTypes = ".pdf,.txt,.md,.csv,.json";

type Prepared = { ok: true; file: Attachment; note: string } | { ok: false; error: string };

function refuse(error: string): Prepared {
  return { ok: false, error };
}

// Drawing the photo again leaves behind its hidden details, such as where it was taken.
function draw(picture: ImageBitmap, side: number, quality: number) {
  const scale = Math.min(1, side / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const context = canvas.getContext("2d");
  if (context === null) {
    return "";
  }

  // A JPEG has no transparency, and what was empty would become black.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL("image/jpeg", quality).split(",")[1] ?? "";
}

async function preparePhoto(file: File, name: string): Promise<Prepared> {
  const unreadable = `Não deu para abrir "${name}". Use uma foto JPG, PNG, WebP ou GIF.`;
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return refuse(unreadable);
  }

  try {
    const content = PHOTO_SIDES.map((side) => () => draw(picture, side, 0.82))
      .values()
      .map((attempt) => attempt())
      .find((image) => image !== "" && image.length <= MAX_PHOTO);
    const preview = draw(picture, PREVIEW_SIDE, 0.7);
    if (content === undefined || preview === "" || preview.length > MAX_PREVIEW) {
      return refuse(unreadable);
    }

    return { ok: true, file: { kind: "photo", name, content, preview }, note: "" };
  } finally {
    picture.close();
  }
}

async function readPdf(file: File) {
  // The reader is large, so it only arrives for whoever sends a PDF.
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
  try {
    if (pdf.numPages > MAX_PAGES) {
      return undefined;
    }

    return (await extractText(pdf, { mergePages: true })).text;
  } finally {
    await pdf.loadingTask.destroy();
  }
}

function packText(name: string, text: string, empty: string): Prepared {
  const clean = text.replaceAll("\0", "").trim();
  if (clean === "") {
    return refuse(empty);
  }

  const note =
    clean.length > MAX_DOCUMENT
      ? `"${name}" é longo. A IA vai ler só os primeiros ${MAX_DOCUMENT.toLocaleString("pt-BR")} caracteres.`
      : "";

  return {
    ok: true,
    file: { kind: "document", name, content: clean.slice(0, MAX_DOCUMENT) },
    note,
  };
}

async function preparePdf(file: File, name: string): Promise<Prepared> {
  try {
    const text = await readPdf(file);
    if (text === undefined) {
      return refuse(`"${name}" tem mais de ${MAX_PAGES} páginas. Envie só a parte que importa.`);
    }

    return packText(name, text, `"${name}" não tem texto, só imagens. Envie fotos das páginas.`);
  } catch {
    return refuse(`Não deu para ler "${name}". O arquivo pode ter senha ou estar danificado.`);
  }
}

async function prepareText(file: File, name: string): Promise<Prepared> {
  const text = await file.text();
  // A file that is not text turns into unreadable signs.
  if (text.includes("\uFFFD") && !text.slice(0, 2000).includes(" ")) {
    return refuse(`Não deu para ler "${name}" como texto.`);
  }

  return packText(name, text, `"${name}" está vazio.`);
}

export async function prepare(file: File): Promise<Prepared> {
  try {
    return await read(file);
  } catch {
    return refuse(`Não deu para abrir "${file.name}". Tente escolher o arquivo de novo.`);
  }
}

async function read(file: File): Promise<Prepared> {
  const name = file.name.trim() === "" ? "arquivo" : file.name.trim().slice(-120);
  if (file.size > MAX_FILE_BYTES) {
    return refuse(`"${name}" passa de 25 MB.`);
  }

  if (file.type.startsWith("image/")) {
    return preparePhoto(file, name);
  }

  if (file.type === "application/pdf" || name.toLowerCase().endsWith(".pdf")) {
    return preparePdf(file, name);
  }

  if (file.type.startsWith("text/") || textTypes.test(name)) {
    return prepareText(file, name);
  }

  return refuse(`Ainda não leio "${name}". Envie uma foto, um PDF ou um arquivo de texto.`);
}
