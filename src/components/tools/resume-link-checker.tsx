"use client";

import { useId, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { LinkCheckReport, Severity } from "@/lib/link-check/analyze";

const ICON: Record<Severity, React.ReactNode> = {
  ok: <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />,
  info: <Info className="size-4 shrink-0 text-sky-600" />,
  warning: <AlertTriangle className="size-4 shrink-0 text-amber-600" />,
  error: <XCircle className="size-4 shrink-0 text-red-600" />,
};

const VERDICT_STYLE: Record<LinkCheckReport["verdict"], string> = {
  works: "border-emerald-200 bg-emerald-50 text-emerald-900",
  "needs-attention": "border-amber-200 bg-amber-50 text-amber-900",
  broken: "border-red-200 bg-red-50 text-red-900",
};

/** Paste-a-link form that calls /api/tools/link-check and renders the report. */
export function ResumeLinkChecker() {
  const inputId = useId();
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LinkCheckReport | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim() || loading) return;
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/tools/link-check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: value }),
      });
      const data = await res.json().catch(() => null);
      if (data?.report) setReport(data.report);
      else setError(data?.error ?? "Something went wrong. Try again.");
    } catch {
      setError("Couldn't reach the checker. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-neutral-200 p-6">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Label htmlFor={inputId}>Your resume link</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id={inputId}
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder="https://drive.google.com/file/d/..."
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={`${inputId}-hint`}
          />
          <Button type="submit" disabled={loading || !value.trim()} className="shrink-0">
            {loading ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : null}
            {loading ? "Checking" : "Check link"}
          </Button>
        </div>
        <p id={`${inputId}-hint`} className={`text-xs ${error ? "text-red-600" : "text-neutral-500"}`}>
          {error ?? "Google Drive, Dropbox, OneDrive, iCloud, Rezume, or any public link. We open it once as a signed-out visitor and store nothing."}
        </p>
      </form>

      {report ? (
        <div className="mt-6" aria-live="polite">
          <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${VERDICT_STYLE[report.verdict]}`}>
            {report.summary}
            <p className="mt-1 break-all text-xs font-normal opacity-80">
              {report.status ? `${report.status} · ` : ""}
              {report.finalUrl}
            </p>
          </div>

          <ul className="mt-4 space-y-3">
            {report.checks.map((check) => (
              <li key={check.id} className="flex gap-2.5">
                <span className="mt-0.5">{ICON[check.severity]}</span>
                <div>
                  <p className="text-sm font-medium text-neutral-900">{check.title}</p>
                  <p className="text-sm text-neutral-600">{check.detail}</p>
                </div>
              </li>
            ))}
          </ul>

          {report.fixes.length > 0 ? (
            <div className="mt-5 rounded-xl bg-neutral-50 p-4">
              <p className="text-sm font-semibold text-neutral-900">How to fix it</p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-neutral-700">
                {report.fixes.map((fix) => (
                  <li key={fix}>{fix}</li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
