export const MAX_PDF_SIZE = 5 * 1024 * 1024;

const ACCEPTED_MIME_TYPES = new Set(["application/pdf", "application/x-pdf"]);

// ISO 32000 requires the file to open with "%PDF-<major>.<minor>" at byte 0.
const PDF_HEADER = /^%PDF-\d\.\d/;

// The spec puts "%%EOF" on the last line; readers (Acrobat, pdf.js) look for it
// in the final 1024 bytes, so allow trailing whitespace or padding up to that.
const EOF_MARKER = "%%EOF";
const EOF_WINDOW = 1024;

export type PdfValidationResult =
  | { ok: true }
  | { ok: false; error: string };

export function validatePdfUpload(file: {
  name: string;
  type: string;
  bytes: Uint8Array;
}): PdfValidationResult {
  const { name, type, bytes } = file;

  if (!name.toLowerCase().endsWith(".pdf")) {
    return { ok: false, error: "Only .pdf files are accepted" };
  }

  if (type && !ACCEPTED_MIME_TYPES.has(type.toLowerCase())) {
    return { ok: false, error: "Only PDF files are accepted" };
  }

  if (bytes.byteLength === 0) {
    return { ok: false, error: "File is empty" };
  }

  if (bytes.byteLength > MAX_PDF_SIZE) {
    return { ok: false, error: "File must be under 5MB" };
  }

  if (!hasPdfHeader(bytes) || !hasEofMarker(bytes)) {
    return {
      ok: false,
      error: "File is not a valid PDF. Export your resume as a PDF and try again.",
    };
  }

  return { ok: true };
}

function hasPdfHeader(bytes: Uint8Array): boolean {
  const head = String.fromCharCode(...bytes.subarray(0, 8));
  return PDF_HEADER.test(head);
}

function hasEofMarker(bytes: Uint8Array): boolean {
  const tail = String.fromCharCode(
    ...bytes.subarray(Math.max(0, bytes.byteLength - EOF_WINDOW))
  );
  return tail.includes(EOF_MARKER);
}
