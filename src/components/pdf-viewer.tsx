"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export function PdfViewer({
  file,
  maxWidth = 900,
  className,
}: {
  file: string;
  maxWidth?: number;
  className?: string;
}) {
  const [pageSizes, setPageSizes] = useState<
    { width: number; height: number }[]
  >([]);
  const latestPdf = useRef<PDFDocumentProxy | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [pageWidth, setPageWidth] = useState<number>(800);

  const updateWidth = useCallback(() => {
    if (!containerRef.current) return;
    const available = containerRef.current.clientWidth - 32;
    setPageWidth(Math.min(available, maxWidth));
  }, [maxWidth]);

  useEffect(() => {
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [updateWidth]);

  const handleLoadSuccess = useCallback(async (pdf: PDFDocumentProxy) => {
    latestPdf.current = pdf;
    const sizes = await Promise.all(
      Array.from({ length: pdf.numPages }, async (_, i) => {
        const page = await pdf.getPage(i + 1);
        const { width, height } = page.getViewport({ scale: 1 });
        return { width, height };
      }),
    );
    if (latestPdf.current === pdf) setPageSizes(sizes);
  }, []);

  return (
    <div
      ref={containerRef}
      className={className ?? "flex-1 overflow-y-auto bg-neutral-100 px-4 py-4"}
    >
      <Document
        file={file}
        onLoadSuccess={handleLoadSuccess}
        loading={
          <div className="flex h-full min-h-[60vh] items-center justify-center">
            <div className="size-6 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600" />
          </div>
        }
        error={
          <div className="flex min-h-[60vh] items-center justify-center text-sm text-neutral-500">
            This resume file isn&apos;t available right now.
          </div>
        }
        className="flex flex-col items-center gap-4"
      >
        {pageSizes.map((size, i) => (
          <div
            key={i + 1}
            style={{
              width: Math.floor(pageWidth),
              height: Math.floor(size.height * (pageWidth / size.width)),
            }}
          >
            <Page
              pageNumber={i + 1}
              width={pageWidth}
              className="shadow-di overflow-hidden rounded-lg"
              loading={
                <div className="size-full animate-pulse rounded-lg bg-white" />
              }
            />
          </div>
        ))}
      </Document>
    </div>
  );
}
