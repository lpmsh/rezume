"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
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
    <footer className="flex shrink-0 justify-center bg-white px-4 py-2">
      <Link
        href={signupHref(SOURCE)}
        prefetch={false}
        target="_blank"
        rel="noopener"
        onClick={() => track("guide_cta_click", { source: SOURCE })}
        className="group inline-flex items-center gap-0.5 text-xs text-neutral-400 transition-colors hover:text-neutral-700"
      >
        Get your free resume link
        <ArrowUpRight
          className="size-3 transition-transform group-hover:-translate-y-px group-hover:translate-x-px"
          aria-hidden
        />
      </Link>
    </footer>
  );
}
