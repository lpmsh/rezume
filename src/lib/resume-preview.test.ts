import { describe, expect, test } from "bun:test";
import { loadImage } from "@napi-rs/canvas";
import { renderResumePreview } from "./resume-preview";

function pdf(mediaBox: string): Uint8Array {
  const content = "BT /F1 48 Tf 72 600 Td (Alex Example) Tj ET";
  return new TextEncoder().encode(
    [
      "%PDF-1.4",
      "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
      "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
      `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox ${mediaBox} /Contents 4 0 R`,
      "/Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> >> endobj",
      `4 0 obj << /Length ${content.length} >> stream`,
      content,
      "endstream endobj",
      "trailer << /Root 1 0 R >>",
      "%%EOF",
      "",
    ].join("\n")
  );
}

describe("renderResumePreview", () => {
  test("renders page 1 as a WebP at the page's aspect ratio", async () => {
    const image = await renderResumePreview(pdf("[0 0 612 792]"));
    expect(image.subarray(8, 12).toString()).toBe("WEBP");
    const { width, height } = await loadImage(image);
    expect([width, height]).toEqual([800, 1035]);
  });

  test("draws text in a font the PDF does not embed", async () => {
    const withText = await renderResumePreview(pdf("[0 0 612 792]"));
    const textOffPage = await renderResumePreview(pdf("[0 0 61.2 79.2]"));
    expect(withText.length).toBeGreaterThan(textOffPage.length * 2);
  });

  test("bounds the height of very tall pages", async () => {
    const { height } = await loadImage(
      await renderResumePreview(pdf("[0 0 100 14400]"))
    );
    expect(height).toBe(1600);
  });

  test("leaves the caller's bytes intact", async () => {
    const bytes = pdf("[0 0 612 792]");
    await renderResumePreview(bytes);
    expect(bytes.byteLength).toBeGreaterThan(0);
  });

  test("rejects a file that is not a readable PDF", async () => {
    const broken = new TextEncoder().encode("%PDF-1.4\nnothing here\n%%EOF");
    await expect(renderResumePreview(broken)).rejects.toThrow();
  });
});
