"use client";

import { useEffect, useState, useRef } from "react";

type SlugStatus = "idle" | "checking" | "available" | "unavailable";

type SlugResult = {
  input: string;
  status: SlugStatus;
  reason?: string;
};

export function useSlugCheck(input: string, debounceMs = 300) {
  const [result, setResult] = useState<SlugResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const isCheckable = !!input && input.length >= 3;

  useEffect(() => {
    if (!isCheckable) return;

    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch(
          `/api/slug/check?slug=${encodeURIComponent(input)}`,
          { signal: controller.signal }
        );
        const data = await res.json();

        if (controller.signal.aborted) return;

        if (data.available) {
          setResult({ input, status: "available" });
        } else {
          setResult({ input, status: "unavailable", reason: data.reason });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setResult({ input, status: "idle" });
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      setResult(null);
    };
  }, [input, isCheckable, debounceMs]);

  if (!isCheckable) return { status: "idle" as const, reason: undefined };
  if (result?.input !== input) return { status: "checking" as const, reason: undefined };
  return { status: result.status, reason: result.reason };
}
