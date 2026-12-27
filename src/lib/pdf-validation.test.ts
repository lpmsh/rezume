import { describe, expect, test } from "bun:test";
import { MAX_PDF_SIZE, validatePdfUpload } from "./pdf-validation";

const encoder = new TextEncoder();

const MINIMAL_PDF = encoder.encode(
  [
    "%PDF-1.4",
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj",
    "trailer << /Root 1 0 R >>",
    "%%EOF",
    "",
  ].join("\n")
);

function pdf(bytes: Uint8Array, name = "resume.pdf", type = "application/pdf") {
  return validatePdfUpload({ name, type, bytes });
}

describe("validatePdfUpload", () => {
  test("accepts a valid PDF", () => {
    expect(pdf(MINIMAL_PDF)).toEqual({ ok: true });
  });

  test("accepts PDF 2.0 and application/x-pdf", () => {
    const v2 = encoder.encode("%PDF-2.0\n%%EOF");
    expect(pdf(v2, "Resume.PDF", "application/x-pdf")).toEqual({ ok: true });
  });

  test("accepts a missing declared type when the bytes are a PDF", () => {
    expect(pdf(MINIMAL_PDF, "resume.pdf", "")).toEqual({ ok: true });
  });

  test("rejects a PNG renamed to .pdf", () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d,
    ]);
    expect(pdf(png).ok).toBe(false);
  });

  test("rejects HTML renamed to .pdf", () => {
    const html = encoder.encode("<!doctype html><script>alert(1)</script>%%EOF");
    expect(pdf(html).ok).toBe(false);
  });

  test("rejects HTML with a PDF header buried after it", () => {
    const polyglot = encoder.encode("<html>\n%PDF-1.4\n%%EOF");
    expect(pdf(polyglot).ok).toBe(false);
  });

  test("rejects a zip (e.g. .docx) renamed to .pdf", () => {
    const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0, 0, 0]);
    expect(pdf(zip).ok).toBe(false);
  });

  test("rejects a PDF header with leading whitespace or BOM", () => {
    expect(pdf(encoder.encode("  %PDF-1.4\n%%EOF")).ok).toBe(false);
    expect(pdf(encoder.encode("\uFEFF%PDF-1.4\n%%EOF")).ok).toBe(false);
  });

  test("rejects a truncated PDF with no %%EOF", () => {
    const truncated = MINIMAL_PDF.subarray(0, 40);
    expect(pdf(truncated).ok).toBe(false);
  });

  test("rejects an empty file", () => {
    expect(pdf(new Uint8Array())).toEqual({ ok: false, error: "File is empty" });
  });

  test("rejects a file over the size limit", () => {
    const big = new Uint8Array(MAX_PDF_SIZE + 1);
    big.set(MINIMAL_PDF);
    big.set(encoder.encode("%%EOF"), big.length - 5);
    expect(pdf(big)).toEqual({ ok: false, error: "File must be under 5MB" });
  });

  test("accepts a file exactly at the size limit", () => {
    const max = new Uint8Array(MAX_PDF_SIZE);
    max.set(MINIMAL_PDF);
    max.set(encoder.encode("%%EOF"), max.length - 5);
    expect(pdf(max)).toEqual({ ok: true });
  });

  test("rejects a non-.pdf extension even with PDF bytes", () => {
    expect(pdf(MINIMAL_PDF, "resume.html").ok).toBe(false);
    expect(pdf(MINIMAL_PDF, "resume.pdf.exe").ok).toBe(false);
  });

  test("rejects a non-PDF declared content type", () => {
    expect(pdf(MINIMAL_PDF, "resume.pdf", "text/html").ok).toBe(false);
    expect(pdf(MINIMAL_PDF, "resume.pdf", "image/png").ok).toBe(false);
  });
});
