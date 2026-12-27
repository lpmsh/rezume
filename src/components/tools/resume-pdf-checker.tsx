"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, AlertTriangle, XCircle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

const MB = 1_000_000;

const SIZE_LIMITS = [
  { site: "Handshake", bytes: 1 * MB, note: "1 MB per document" },
  { site: "LinkedIn Easy Apply", bytes: 2 * MB, note: "under 2 MB recommended" },
  { site: "USAJOBS", bytes: 5 * MB, note: "5 MB" },
];

const MAX_INSPECT_BYTES = 50 * MB;
const MIN_TEXT_CHARS_PER_PAGE = 50;

type Status = "pass" | "warn" | "fail";

interface Check {
  id: string;
  status: Status;
  title: string;
  detail: string;
  fix?: string;
}

interface Report {
  checks: Check[];
}

function formatSize(bytes: number): string {
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / 1000))} KB`;
  return `${(bytes / MB).toFixed(2)} MB`;
}

function checkSize(bytes: number): Check {
  const over = SIZE_LIMITS.filter((l) => bytes > l.bytes);
  const title = `File size: ${formatSize(bytes)}`;
  if (over.length === 0) {
    return {
      id: "size",
      status: "pass",
      title,
      detail: "Under every common limit, including Handshake's 1 MB.",
    };
  }
  const names = over.map((l) => `${l.site} (${l.note})`).join(", ");
  return {
    id: "size",
    status: over.length === SIZE_LIMITS.length ? "fail" : "warn",
    title,
    detail: `Over the limit for ${names}.`,
    fix: 'Remove or compress photos, logos, and background images, then export again with a "minimum size" or "reduce file size" option.',
  };
}

const NAME_RULES: { test: (base: string) => boolean; problem: string }[] = [
  { test: (b) => /\s/.test(b), problem: "contains spaces" },
  {
    test: (b) => /(^|[^a-z])(final|draft|copy|new|old|latest|updated|v\d+)([^a-z]|$)/i.test(b),
    problem: 'has a version word like "final", "v3", "draft", or "copy"',
  },
  { test: (b) => /\(\d+\)/.test(b), problem: 'has a duplicate marker like "(1)"' },
  { test: (b) => /[^A-Za-z0-9._-]/.test(b.replace(/[\s()]/g, "")), problem: "has special characters" },
  { test: (b) => /^(resume|cv|document|untitled|scan)[-_ ]?\d*$/i.test(b), problem: "doesn't include your name" },
  { test: (b) => b.length > 60, problem: "is very long" },
];

function checkFileName(name: string): Check {
  const ext = name.match(/\.([^.]+)$/)?.[1] ?? "";
  const base = ext ? name.slice(0, -(ext.length + 1)) : name;
  const problems = NAME_RULES.filter((r) => r.test(base)).map((r) => r.problem);
  if (ext.toLowerCase() !== "pdf") problems.push("doesn't end in .pdf");
  const title = `File name: ${name}`;
  if (problems.length === 0) {
    return { id: "name", status: "pass", title, detail: "Clean and professional." };
  }
  return {
    id: "name",
    status: "warn",
    title,
    detail: `The name ${problems.join("; ")}. Recruiters see the file name when they download it.`,
    fix: "Rename it to something like FirstName-LastName-Resume.pdf.",
  };
}

function checkPages(pageCount: number): Check {
  const title = `Pages: ${pageCount}`;
  if (pageCount <= 2) {
    return {
      id: "pages",
      status: "pass",
      title,
      detail: "One or two pages fits most applications, including USAJOBS's 2-page limit.",
    };
  }
  return {
    id: "pages",
    status: "warn",
    title,
    detail: "Longer than 2 pages. USAJOBS asks for 2 pages or less, and most recruiters expect one or two.",
    fix: "Trim older roles and repeated bullet points to get it to one or two pages.",
  };
}

function checkTextLayer(pageCount: number, textPages: number, totalChars: number): Check {
  if (textPages === pageCount) {
    return {
      id: "text",
      status: "pass",
      title: "Text layer: found",
      detail: `Every page has selectable text (${totalChars.toLocaleString("en-US")} characters), so applicant tracking systems can read it.`,
    };
  }
  if (textPages === 0) {
    return {
      id: "text",
      status: "fail",
      title: "Text layer: missing",
      detail: "No selectable text was found. This looks like a scan or an image, which applicant tracking systems can't read.",
      fix: "Export the PDF from the original document (Word, Google Docs, Pages) instead of scanning or photographing it.",
    };
  }
  return {
    id: "text",
    status: "warn",
    title: `Text layer: ${textPages} of ${pageCount} pages`,
    detail: "Some pages have little or no selectable text, so parts of the resume may be images.",
    fix: "Make sure every section is real text, not a picture of text, and export again.",
  };
}

const URL_IN_TEXT =
  /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|io|so|dev|me|org|net|co|ai|app)\/\S*/gi;

function checkLinks(linkCount: number, textUrls: number): Check {
  const title = `Clickable links: ${linkCount || "none"}`;
  if (linkCount > 0) {
    return {
      id: "links",
      status: "pass",
      title,
      detail:
        textUrls > linkCount
          ? `${linkCount} link${linkCount === 1 ? " is" : "s are"} clickable, but about ${textUrls} URLs appear in the text, so some may be plain text. Open the PDF and click each one.`
          : "Links in this PDF open when clicked. Click each one to make sure it goes to the right page.",
    };
  }
  if (textUrls > 0) {
    return {
      id: "links",
      status: "warn",
      title,
      detail: `Found ${textUrls} URL${textUrls === 1 ? "" : "s"} in the text, but none are clickable.`,
      fix: 'Add real hyperlinks in your editor (select the text, then Insert > Link) and export with "Save as PDF" or "Download PDF" rather than "Print to PDF", which can drop links.',
    };
  }
  return {
    id: "links",
    status: "warn",
    title,
    detail: "No links found. A clickable LinkedIn, portfolio, or resume link lets a recruiter see more in one click.",
    fix: "Add at least one link (LinkedIn or a portfolio) as a real hyperlink.",
  };
}

async function inspectPdf(file: File): Promise<Report> {
  const sizeCheck = checkSize(file.size);
  const nameCheck = checkFileName(file.name);
  if (file.size > MAX_INSPECT_BYTES) return { checks: [sizeCheck, nameCheck] };

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const data = new Uint8Array(await file.arrayBuffer());
  let doc;
  try {
    doc = await pdfjs.getDocument({ data }).promise;
  } catch (err) {
    const isPassword = err instanceof Error && err.name === "PasswordException";
    return {
      checks: [
        sizeCheck,
        {
          id: "open",
          status: "fail",
          title: isPassword ? "PDF is password-protected" : "PDF couldn't be opened",
          detail: isPassword
            ? "Job sites and applicant tracking systems can't open password-protected resumes."
            : "The file looks damaged or isn't a real PDF, so a job site may reject it too.",
          fix: isPassword
            ? "Remove the password and export the PDF again."
            : "Export a fresh PDF from the original document and try again.",
        },
        nameCheck,
      ],
    };
  }

  try {
    let textPages = 0;
    let totalChars = 0;
    let linkCount = 0;
    let textUrls = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const [content, annotations] = await Promise.all([
        page.getTextContent(),
        page.getAnnotations(),
      ]);
      const text = content.items.map((item) => ("str" in item ? item.str : "")).join(" ");
      const chars = text.replace(/\s/g, "").length;
      totalChars += chars;
      if (chars >= MIN_TEXT_CHARS_PER_PAGE) textPages++;
      textUrls += text.match(URL_IN_TEXT)?.length ?? 0;
      linkCount += annotations.filter(
        (a: { subtype?: string; url?: string; unsafeUrl?: string }) =>
          a.subtype === "Link" && Boolean(a.url || a.unsafeUrl),
      ).length;
      page.cleanup();
    }
    return {
      checks: [
        sizeCheck,
        checkTextLayer(doc.numPages, textPages, totalChars),
        checkPages(doc.numPages),
        checkLinks(linkCount, textUrls),
        nameCheck,
      ],
    };
  } finally {
    void doc.destroy();
  }
}

const STATUS_ICON = {
  pass: <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-label="Pass" />,
  warn: <AlertTriangle className="size-5 shrink-0 text-amber-500" aria-label="Warning" />,
  fail: <XCircle className="size-5 shrink-0 text-red-600" aria-label="Problem" />,
} as const;

/**
 * Client-side resume PDF checker. The file is read with pdf.js in the browser
 * (loaded only after a file is picked) and is never uploaded anywhere.
 */
export function ResumePdfChecker() {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file || busy) return;
    setError(null);
    setReport(null);
    setBusy(true);
    try {
      setReport(await inspectPdf(file));
    } catch {
      setError("Something went wrong reading that file. Try exporting the PDF again.");
    } finally {
      setBusy(false);
    }
  }

  const fixes = report?.checks.filter((c) => c.fix) ?? [];

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
      <label
        htmlFor={inputId}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFile(e.dataTransfer.files[0]);
        }}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-8 text-center hover:border-neutral-400"
      >
        <FileText className="size-6 text-neutral-400" aria-hidden />
        <span className="text-sm font-medium text-neutral-800">
          {busy ? "Checking…" : "Choose a resume PDF or drop it here"}
        </span>
        <span className="text-xs text-neutral-500">
          Checked in your browser. The file is never uploaded.
        </span>
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {report && (
        <div className="mt-6" aria-live="polite">
          <ul className="divide-y divide-neutral-100">
            {report.checks.map((check) => (
              <li key={check.id} className="flex gap-3 py-3">
                {STATUS_ICON[check.status]}
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-neutral-900">{check.title}</p>
                  <p className="mt-0.5 text-sm text-neutral-600">{check.detail}</p>
                </div>
              </li>
            ))}
          </ul>

          {fixes.length > 0 ? (
            <div className="mt-4 rounded-xl bg-amber-50 p-4">
              <p className="text-sm font-semibold text-neutral-900">Fix-it checklist</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-neutral-700">
                {fixes.map((c) => (
                  <li key={c.id}>{c.fix}</li>
                ))}
              </ol>
              {fixes.some((c) => c.id === "size") && (
                <p className="mt-3 text-sm text-neutral-600">
                  Every job site&apos;s limit and step-by-step shrinking tips:{" "}
                  <Link
                    href="/guides/resume-file-size-limits"
                    className="underline decoration-neutral-300 underline-offset-2"
                  >
                    resume file size limits by job site
                  </Link>
                  .
                </p>
              )}
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-neutral-800">
              Looks good. This PDF is ready to upload.
            </p>
          )}

          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => inputRef.current?.click()}
          >
            Check another PDF
          </Button>
        </div>
      )}
    </div>
  );
}
