import { NextRequest, NextResponse } from "next/server";
import { redis } from "@/lib/redis";
import { SafeFetchError, UnsafeUrlError, parsePublicUrl, safeFetch } from "@/lib/link-check/safe-fetch";
import { analyzeFetch, failureReport } from "@/lib/link-check/analyze";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW = 600; // 10 minutes

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

async function rateLimited(ip: string): Promise<boolean> {
  try {
    const key = `link-check:${ip}`;
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, RATE_LIMIT_WINDOW);
    return count > RATE_LIMIT_MAX;
  } catch {
    return false;
  }
}

const NO_STORE = { "cache-control": "no-store", "x-robots-tag": "noindex" };

/**
 * Resume link checker: fetches the submitted URL once through safeFetch
 * (SSRF-guarded on every hop) and returns a report. Nothing is stored.
 */
export async function POST(request: NextRequest) {
  if (await rateLimited(clientIp(request))) {
    return NextResponse.json(
      { error: "Too many checks. Try again in a few minutes." },
      { status: 429, headers: NO_STORE },
    );
  }

  let raw: unknown;
  try {
    raw = (await request.json())?.url;
  } catch {
    raw = undefined;
  }
  if (typeof raw !== "string") {
    return NextResponse.json({ error: "Enter a web address." }, { status: 400, headers: NO_STORE });
  }

  let url: URL;
  try {
    url = parsePublicUrl(raw);
  } catch (err) {
    const message = err instanceof UnsafeUrlError ? err.message : "Enter a web address.";
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }

  try {
    const result = await safeFetch(url);
    return NextResponse.json({ report: analyzeFetch(url, result) }, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof SafeFetchError) {
      if (err.code === "unsafe") {
        return NextResponse.json({ error: err.message }, { status: 400, headers: NO_STORE });
      }
      return NextResponse.json({ report: failureReport(url, err.message, err.hops) }, { headers: NO_STORE });
    }
    return NextResponse.json({ error: "Something went wrong checking that link." }, { status: 500, headers: NO_STORE });
  }
}
