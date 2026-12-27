"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { useSlugCheck } from "@/hooks/use-slug-check";
import { Button } from "@/components/ui/button";

/** Live "rezume.so/<slug>" availability check + claim, the homepage's primary CTA. */
export function SlugClaim() {
  const [slug, setSlug] = useState("");
  const { status, reason } = useSlugCheck(slug);
  const router = useRouter();

  function handleClaim() {
    if (status === "available") {
      router.push(`/signup?slug=${encodeURIComponent(slug)}`);
    }
  }

  return (
    <div className="flex flex-col gap-2 pt-5">
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0 flex items-center h-9 rounded-lg border border-neutral-200 px-3 transition-colors focus-within:border-violet-400">
          <span className="shrink-0 text-sm text-neutral-400">rezume.so/</span>
          <input
            aria-label="Choose your resume URL"
            className="flex-1 min-w-0 bg-transparent px-0.5 text-sm outline-none placeholder:text-neutral-300"
            placeholder="yourname"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            onKeyDown={(e) => e.key === "Enter" && handleClaim()}
          />
          {slug.length >= 3 && (
            <div className="shrink-0">
              {status === "checking" && (
                <div className="size-3.5 animate-spin rounded-full border-2 border-neutral-200 border-t-violet-500" />
              )}
              {status === "available" && (
                <Check className="size-3.5 text-emerald-500" />
              )}
              {status === "unavailable" && (
                <X className="size-3.5 text-red-400" />
              )}
            </div>
          )}
        </div>
        <Button
          size="sm"
          className="h-9"
          onClick={handleClaim}
          disabled={status !== "available"}
        >
          Claim
        </Button>
      </div>

      <p
        className={`text-xs h-4 ${
          slug.length >= 3 && status === "available"
            ? "text-emerald-600"
            : slug.length >= 3 && status === "unavailable"
              ? "text-red-500"
              : "invisible"
        }`}
      >
        {slug.length >= 3 && status === "available"
          ? `rezume.so/${slug} is available`
          : slug.length >= 3 && status === "unavailable"
            ? reason
            : "\u00A0"}
      </p>
    </div>
  );
}
