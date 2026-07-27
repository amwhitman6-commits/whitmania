// Copies the PDF.js worker into public/ so the browser can load it.
//
// PDF.js does its parsing in a background worker that must be fetched over HTTP.
// Referencing it with `new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url)`
// does NOT work: bundlers only special-case relative paths there, so a bare package
// specifier resolves against the chunk URL and 404s — breaking every PDF upload with
// no obvious error. Copying it to public/ gives it a stable, real URL in dev and on Vercel.
//
// Runs automatically on `npm install` (postinstall).

import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "node_modules/pdfjs-dist/build/pdf.worker.min.mjs");
const destination = join(root, "public/pdf.worker.min.mjs");

if (!existsSync(source)) {
  console.warn("[copy-pdf-worker] pdfjs-dist not installed yet — skipping.");
  process.exit(0);
}

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
console.log("[copy-pdf-worker] public/pdf.worker.min.mjs updated.");
