import { getSessionCookie } from "better-auth/cookies";
import { NextRequest, NextResponse } from "next/server";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE_SECONDS,
  attributionFromRequest,
  parseAttribution,
  serializeAttribution,
} from "@/lib/attribution";

async function getSession(request: NextRequest) {
  const sessionToken = getSessionCookie(request.headers);

  if (!sessionToken) return null;

  try {
    const sessionRes = await fetch(new URL("/api/auth/get-session", request.url), {
      headers: {
        cookie: request.headers.get("cookie") ?? "",
      },
    });

    if (!sessionRes.ok) return null;

    return sessionRes.json();
  } catch {
    return null;
  }
}

// First-touch signup attribution: remember where a visitor came from on the
// public entry pages so the slug claim can persist it to the User row.
// A visitor who first landed on a guide from search already has a cookie with
// no ref, so a later CTA click (?ref=guide-<slug>) fills the ref in; every
// other first-touch field is kept.
function withAttribution(request: NextRequest, response: NextResponse) {
  const existing = request.cookies.has(ATTRIBUTION_COOKIE)
    ? parseAttribution(request.cookies.get(ATTRIBUTION_COOKIE)?.value)
    : null;
  if (request.cookies.has(ATTRIBUTION_COOKIE) && (!existing || existing.ref)) {
    return response;
  }
  const incoming = attributionFromRequest(
    request.nextUrl,
    request.headers.get("referer"),
    request.headers.get("host") ?? request.nextUrl.host,
  );
  if (!incoming || (existing && !incoming.ref)) return response;
  const attribution = existing ? { ...existing, ref: incoming.ref } : incoming;
  response.cookies.set(ATTRIBUTION_COOKIE, serializeAttribution(attribution), {
    path: "/",
    maxAge: ATTRIBUTION_MAX_AGE_SECONDS,
    sameSite: "lax",
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
  });
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protected routes: redirect to login if not authenticated
  if (pathname.startsWith("/app")) {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  }

  // Auth pages: redirect to /app if already authenticated
  if (pathname === "/login" || pathname === "/signup") {
    const session = await getSession(request);
    if (session) {
      return NextResponse.redirect(new URL("/app", request.url));
    }
    return withAttribution(request, NextResponse.next());
  }

  // Homepage: redirect to /app if authenticated
  if (pathname === "/") {
    const session = await getSession(request);
    if (session) {
      return NextResponse.redirect(new URL("/app", request.url));
    }
    return withAttribution(request, NextResponse.next());
  }

  // Guides and tools: organic search is their main entry point, so capture the referrer.
  if (
    pathname === "/guides" ||
    pathname.startsWith("/guides/") ||
    pathname === "/tools" ||
    pathname.startsWith("/tools/")
  ) {
    return withAttribution(request, NextResponse.next());
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/signup",
    "/app/:path*",
    "/guides",
    "/guides/:path*",
    "/tools",
    "/tools/:path*",
  ],
};
