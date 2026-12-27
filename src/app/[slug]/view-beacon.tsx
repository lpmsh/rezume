"use client";

import { useEffect } from "react";

/** Records one view after the page hydrates. The server dedupes and filters. */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, referrer: document.referrer }),
      keepalive: true,
      priority: "low",
    }).catch(() => {});
  }, [slug]);

  return null;
}
