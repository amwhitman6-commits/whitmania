// ============================================================
// File parsers — turn an uploaded file into plain text
// ============================================================
// The original build read every file with readAsText(), which works for
// .txt/.csv but produces binary garbage for .pptx/.docx (they are ZIP
// archives of XML) — that was the "what is the definition of ▒▒▒" bug.
// Each format now gets a real parser.

import JSZip from "jszip";

export type ParsedFile = { text: string; warning?: string };

const XML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
};

function decodeXml(s: string): string {
  return s
    .replace(/&(amp|lt|gt|quot|apos);/g, (m) => XML_ENTITIES[m])
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

/** Pull the text out of an OOXML fragment, given the tag that holds text runs. */
function extractRuns(xml: string, textTag: string, breakTags: string[]): string {
  let out = xml;
  // Turn structural boundaries into newlines before stripping tags
  for (const tag of breakTags) {
    out = out.replace(new RegExp(`</${tag}>`, "g"), "\n");
  }
  const matches = out.match(new RegExp(`<${textTag}[^>]*>([\\s\\S]*?)</${textTag}>|\\n`, "g")) ?? [];
  return matches
    .map((m) => {
      if (m === "\n") return "\n";
      const inner = m.replace(new RegExp(`^<${textTag}[^>]*>|</${textTag}>$`, "g"), "");
      return decodeXml(inner);
    })
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function parsePptx(file: File): Promise<ParsedFile> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slideNames = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => {
      const num = (s: string) => Number(s.match(/slide(\d+)\.xml/)![1]);
      return num(a) - num(b);
    });
  const notesNames = Object.keys(zip.files).filter((n) =>
    /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n)
  );

  const parts: string[] = [];
  for (let i = 0; i < slideNames.length; i++) {
    const xml = await zip.files[slideNames[i]].async("string");
    // <a:t> holds text runs; </a:p> ends a paragraph/bullet
    const text = extractRuns(xml, "a:t", ["a:p"]);
    if (text) parts.push(`--- Slide ${i + 1} ---\n${text}`);
  }
  for (const name of notesNames) {
    const xml = await zip.files[name].async("string");
    const text = extractRuns(xml, "a:t", ["a:p"]);
    if (text) parts.push(`--- Speaker notes ---\n${text}`);
  }

  if (!parts.length) {
    return {
      text: "",
      warning:
        "No text found in this PowerPoint. If the slides are images or scans, the text can't be read automatically.",
    };
  }
  return { text: parts.join("\n\n") };
}

async function parseDocx(file: File): Promise<ParsedFile> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const doc = zip.files["word/document.xml"];
  if (!doc) return { text: "", warning: "This Word file appears to be empty or corrupted." };
  const xml = await doc.async("string");
  // <w:t> holds text runs; </w:p> ends a paragraph
  const text = extractRuns(xml, "w:t", ["w:p"]);
  return text
    ? { text }
    : { text: "", warning: "No readable text found in this Word document." };
}

async function parsePdf(file: File): Promise<ParsedFile> {
  const pdfjs = await import("pdfjs-dist");
  // Served from public/ by scripts/copy-pdf-worker.mjs (runs on postinstall).
  // A bare specifier in `new URL(..., import.meta.url)` is NOT resolved as a
  // module path by the bundler — it resolves relative to the chunk URL and 404s,
  // which silently breaks every PDF upload.
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (text) pages.push(text);
  }
  if (!pages.length) {
    return {
      text: "",
      warning:
        "No text found in this PDF. Scanned or photographed pages need to be typed or pasted in manually.",
    };
  }
  return { text: pages.join("\n\n") };
}

async function parseText(file: File): Promise<ParsedFile> {
  return { text: (await file.text()).trim() };
}

const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

/**
 * A problem with the file itself that the teacher can act on (wrong format, too
 * big, password-protected). Anything else is our bug and must not be reported as
 * if the teacher's document were at fault.
 */
export class FileProblemError extends Error {}

/** True when PDF.js reports the document needs a password to open. */
function isPasswordProtected(err: unknown): boolean {
  const name = (err as { name?: string })?.name;
  return name === "PasswordException";
}

/** Extract plain text from a teacher-uploaded file. Throws with a teacher-readable message. */
export async function parseFile(file: File): Promise<ParsedFile> {
  if (file.size > MAX_BYTES) {
    throw new FileProblemError(
      "That file is larger than 20 MB. Try splitting it into smaller files."
    );
  }
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  try {
    switch (ext) {
      case "pptx":
        return await parsePptx(file);
      case "docx":
        return await parseDocx(file);
      case "pdf":
        return await parsePdf(file);
      case "txt":
      case "csv":
      case "md":
      case "tsv":
        return await parseText(file);
      case "ppt":
      case "doc":
        throw new FileProblemError(
          `.${ext} is the old Office format. Open it and use "Save As" to pick .${ext}x, then upload again.`
        );
      default:
        throw new FileProblemError(
          `Can't read .${ext} files yet. Supported: PDF, PowerPoint (.pptx), Word (.docx), TXT, CSV.`
        );
    }
  } catch (err) {
    if (err instanceof FileProblemError) throw err;

    if (isPasswordProtected(err)) {
      throw new FileProblemError(
        `"${file.name}" is password-protected. Open it, save an unprotected copy, and upload that.`
      );
    }

    // Anything reaching here is a bug on our side, not a bad document. Say so —
    // and leave the real error in the console so it can actually be diagnosed.
    console.error(`File parsing failed for "${file.name}":`, err);
    throw new Error(
      `Something went wrong on our end while reading "${file.name}" — this is an app problem, not a problem with your file. You can paste the text below instead, and please report it.`
    );
  }
}

export const ACCEPTED_EXTENSIONS = ".pdf,.pptx,.docx,.txt,.csv,.md,.tsv";
