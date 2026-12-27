"use client";

import { useState } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Copy, Mail, QrCode } from "lucide-react";

type ShareAction = "copy_link" | "linkedin_guide" | "qr" | "email_signature";

function trackShare(action: ShareAction) {
  track("share_kit_action", { action });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function copyRich(html: string, text: string) {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
    } catch {
      await navigator.clipboard.writeText(text);
    }
    return;
  }
  await navigator.clipboard.writeText(text);
}

function useCopied() {
  const [copied, setCopied] = useState(false);
  function flash() {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return [copied, flash] as const;
}

export function ShareKitDialog({
  open,
  onOpenChange,
  url,
  slug,
  name,
  justUploaded,
  onOpenQr,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string;
  slug: string;
  name: string;
  justUploaded: boolean;
  onOpenQr: () => void;
}) {
  const [linkCopied, flashLink] = useCopied();
  const [signatureCopied, flashSignature] = useCopied();
  const displayUrl = `rezume.so/${slug}`;
  const signatureText = `${name}\nResume: ${url}`;
  const signatureHtml = `${escapeHtml(name)}<br>Resume: <a href="${escapeHtml(url)}">${escapeHtml(displayUrl)}</a>`;

  async function handleCopyLink() {
    await navigator.clipboard.writeText(url);
    trackShare("copy_link");
    flashLink();
  }

  async function handleCopySignature() {
    await copyRich(signatureHtml, signatureText);
    trackShare("email_signature");
    flashSignature();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {justUploaded ? "Your resume is live" : "Share your resume"}
          </DialogTitle>
          <DialogDescription>
            Put your link where recruiters already look. Every visit shows up in
            your analytics.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <section className="flex items-center gap-2">
            <div className="flex-1 flex items-center h-9 rounded-lg border border-neutral-200 px-3 text-sm text-black truncate">
              {displayUrl}
            </div>
            <Button size="sm" onClick={handleCopyLink}>
              {linkCopied ? <Check className="size-4 mr-1.5" /> : <Copy className="size-4 mr-1.5" />}
              {linkCopied ? "Copied" : "Copy link"}
            </Button>
          </section>

          <section className="flex flex-col gap-2">
            <p className="text-sm font-medium text-black">Add it to LinkedIn Featured</p>
            <ol className="list-decimal pl-5 text-sm text-neutral-600 flex flex-col gap-1">
              <li>On your LinkedIn profile, click <strong>Add profile section</strong>, then <strong>Add featured</strong>.</li>
              <li>Click the <strong>+</strong> icon and choose <strong>Add a link</strong>.</li>
              <li>Paste your link, title it &quot;Resume, {name}&quot;, and save.</li>
            </ol>
            <Link
              href="/guides/resume-link-for-linkedin"
              target="_blank"
              onClick={() => trackShare("linkedin_guide")}
              className="text-sm text-violet-600 hover:text-violet-700 w-fit"
            >
              Full LinkedIn guide
            </Link>
          </section>

          <section className="flex flex-col gap-2">
            <p className="text-sm font-medium text-black">Email signature</p>
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-700">
              <p>{name}</p>
              <p>
                Resume: <span className="text-violet-600 underline">{displayUrl}</span>
              </p>
            </div>
            <Button variant="outline" size="sm" className="w-fit" onClick={handleCopySignature}>
              {signatureCopied ? <Check className="size-4 mr-1.5" /> : <Mail className="size-4 mr-1.5" />}
              {signatureCopied ? "Copied" : "Copy signature"}
            </Button>
          </section>

          <section className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-black">QR code</p>
              <p className="text-xs text-neutral-500">For business cards, printed resumes, and career fairs.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => {
                trackShare("qr");
                onOpenQr();
              }}
            >
              <QrCode className="size-4 mr-1.5" />
              Get QR code
            </Button>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
