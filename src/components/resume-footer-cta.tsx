"use client";

import Link from "next/link";
import { track } from "@vercel/analytics";
import { signupHref } from "@/lib/signup-ref";

const SOURCE = "resume-footer";

/**
 * Slim footer on hosted resume pages for free-plan users (the product's viral
 * loop): invites viewers to get their own resume link. Server-rendered with a
 * fixed height below the viewer, so it never overlaps the resume or shifts
 * layout. Paid plans hide it (gated by the caller via `showsAttribution`).
 *
 * Opens signup in a new tab so the resume stays open. `prefetch={false}` keeps
 * the `?ref` click reaching the proxy, which records it for `User.signupRef`.
 */
export function ResumeFooterCta() {
  return (
    <footer className="shrink-0 bg-white px-4 py-2">
      <Link
        href={signupHref(SOURCE)}
        prefetch={false}
        target="_blank"
        rel="noopener"
        onClick={() => track("guide_cta_click", { source: SOURCE })}
        className="group mx-auto flex w-fit flex-col items-center text-center sm:flex-row sm:gap-2"
      >
        <span className="flex items-center gap-1.5 text-sm font-medium text-neutral-600 transition-colors group-hover:text-neutral-900">
          <span className="size-2.5 rounded-[3px] bg-violet-500" aria-hidden />
          Get your own free resume link
          <span
            className="transition-transform group-hover:translate-x-0.5"
            aria-hidden
          >
            →
          </span>
        </span>
        <span className="text-xs text-neutral-400">
          Upload a PDF, get rezume.so/yourname
        </span>
      </Link>
    </footer>
  );
}
