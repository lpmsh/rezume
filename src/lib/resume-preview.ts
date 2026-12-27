import path from "node:path";

const PREVIEW_WIDTH = 800;
// Bounds the canvas for odd page shapes (posters, receipts); Letter and A4
// come out at 1035 and 1131.
const PREVIEW_MAX_HEIGHT = 1600;
const WEBP_QUALITY = 55;
// Decoded images past this are skipped, so a crafted PDF can't exhaust memory.
const MAX_IMAGE_PIXELS = 40_000_000;
const RENDER_TIMEOUT_MS = 20_000;

const PDFJS_DIR = path.join(process.cwd(), "node_modules/pdfjs-dist");

/**
 * Render page 1 of a PDF to WebP. Throws if the PDF can't be parsed, needs a
 * password, or takes too long.
 *
 * pdf.js and the native canvas load on first use, not at import, so routes
 * that import this file don't pay for them on a cold start.
 */
export async function renderResumePreview(pdf: Uint8Array): Promise<Buffer> {
  const [{ createCanvas }, pdfjs, worker] = await Promise.all([
    import("@napi-rs/canvas"),
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    // @ts-expect-error pdfjs-dist ships no types for the worker module
    import("pdfjs-dist/legacy/build/pdf.worker.mjs"),
  ]);
  // Node has no Web Worker, so pdf.js runs the worker code in-process. Handing
  // it over here avoids a runtime import that file tracing can't see.
  Object.assign(globalThis, { pdfjsWorker: worker });

  const loadingTask = pdfjs.getDocument({
    // pdf.js takes ownership of the array it is given, so pass a copy.
    data: new Uint8Array(pdf),
    standardFontDataUrl: path.join(PDFJS_DIR, "standard_fonts/"),
    cMapUrl: path.join(PDFJS_DIR, "cmaps/"),
    wasmUrl: path.join(PDFJS_DIR, "wasm/"),
    isEvalSupported: false,
    maxImageSize: MAX_IMAGE_PIXELS,
    verbosity: pdfjs.VerbosityLevel.ERRORS,
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Resume preview render timed out")),
      RENDER_TIMEOUT_MS
    );
  });

  const render = async () => {
    const doc = await loadingTask.promise;
    const page = await doc.getPage(1);
    const natural = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: Math.min(
        PREVIEW_WIDTH / natural.width,
        PREVIEW_MAX_HEIGHT / natural.height
      ),
    });
    const canvas = createCanvas(
      Math.max(1, Math.round(viewport.width)),
      Math.max(1, Math.round(viewport.height))
    );
    await page.render({
      canvas: canvas as unknown as HTMLCanvasElement,
      viewport,
    }).promise;
    return canvas.encode("webp", WEBP_QUALITY);
  };

  try {
    return await Promise.race([render(), timeout]);
  } finally {
    clearTimeout(timer);
    await loadingTask.destroy();
  }
}
