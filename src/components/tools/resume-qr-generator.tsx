"use client";

import { useEffect, useId, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const QR_OPTIONS = {
  margin: 4,
  errorCorrectionLevel: "M",
  color: { dark: "#000000", light: "#ffffff" },
} as const;

const PNG_WIDTH = 1200;

/** Accept "rezume.so/jane" as well as full URLs; returns null when it isn't a usable web link. */
function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}

/**
 * Client-side QR generator for any link. Nothing is sent to a server: the
 * code is drawn in the browser with the `qrcode` package.
 */
export function ResumeQrGenerator() {
  const inputId = useId();
  const [value, setValue] = useState("");
  const [rendered, setRendered] = useState<{ url: string; svg: string } | null>(null);
  const url = normalizeUrl(value);
  const svg = url && rendered?.url === url ? rendered.svg : null;

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    QRCode.toString(url, { ...QR_OPTIONS, type: "svg" }).then((markup) => {
      if (!cancelled) setRendered({ url, svg: markup });
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  async function handleDownloadPng() {
    if (!url) return;
    const dataUrl = await QRCode.toDataURL(url, { ...QR_OPTIONS, width: PNG_WIDTH });
    const blob = await (await fetch(dataUrl)).blob();
    downloadBlob(blob, "resume-qr-code.png");
  }

  function handleDownloadSvg() {
    if (!svg) return;
    downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "resume-qr-code.svg");
  }

  const showError = value.trim().length > 0 && !url;

  return (
    <div className="flex flex-col gap-6 rounded-2xl border border-neutral-200 p-6 sm:flex-row sm:items-start">
      <div className="flex flex-1 flex-col gap-3">
        <Label htmlFor={inputId}>Your resume link</Label>
        <Input
          id={inputId}
          type="url"
          inputMode="url"
          autoComplete="url"
          placeholder="rezume.so/yourname"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={showError}
          aria-describedby={`${inputId}-hint`}
        />
        <p id={`${inputId}-hint`} className="text-xs text-neutral-500">
          {showError
            ? "Enter a web address, like rezume.so/yourname or linkedin.com/in/yourname."
            : url
              ? `Encodes: ${url}`
              : "Paste any link: your Rezume page, LinkedIn, portfolio, or a shared PDF."}
        </p>
        <div className="mt-2 flex gap-2">
          <Button variant="outline" disabled={!url} onClick={handleDownloadPng}>
            <Download className="mr-1.5 size-4" />
            PNG
          </Button>
          <Button variant="outline" disabled={!svg} onClick={handleDownloadSvg}>
            <Download className="mr-1.5 size-4" />
            SVG
          </Button>
        </div>
      </div>

      <div className="flex shrink-0 justify-center">
        {svg ? (
          <div
            role="img"
            aria-label={`QR code for ${url}`}
            className="size-48 [&>svg]:size-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className="flex size-48 items-center justify-center rounded-lg border border-dashed border-neutral-300 px-6 text-center text-xs text-neutral-400">
            Your QR code appears here
          </div>
        )}
      </div>
    </div>
  );
}
