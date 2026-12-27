import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getResume } from "@/lib/r2";
import { inlinePdfDisposition } from "@/lib/content-disposition";
import { resumePdfCacheTag } from "@/lib/pdf-cache";

/**
 * Public, CDN-cacheable PDF endpoint for a hosted resume.
 *
 * The page links here with `?v=<createdAt>` of the current primary resume.
 * Any other `v` (an old resume, a deleted one, a made-up value) gets a 404,
 * so old links stop working once the CDN copy is purged or expires, and junk
 * `v` values can't be used to pull bytes from R2.
 *
 * `createdAt` rather than `updatedAt`: view counting bumps `updatedAt`, which
 * would 404 the PDF fetch right after the page that counted the view.
 *
 * The bytes for a resume id never change, so `<id>-<createdAt>` is a strong
 * ETag. The browser copy goes stale after 60s (sooner once the CDN's `Age` is
 * subtracted), and the ETag lets it revalidate with a 304 instead of
 * re-downloading. A matching `If-None-Match` is answered without reading R2.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const version = request.nextUrl.searchParams.get("v");

  const resume = await prisma.resume.findFirst({
    where: { slug, namedSlug: null, isPublic: true, isPrimary: true },
    select: { id: true, r2Key: true, displayName: true, createdAt: true },
  });

  if (!resume || version !== String(resume.createdAt.getTime())) {
    return notFound();
  }

  const etag = `"${resume.id}-${resume.createdAt.getTime()}"`;
  const browserCacheControl = "public, max-age=60";

  if (matchesEtag(request.headers.get("if-none-match"), etag)) {
    return new NextResponse(null, {
      status: 304,
      headers: { ETag: etag, "Cache-Control": browserCacheControl },
    });
  }

  const { body, contentLength } = await getResume(resume.r2Key);
  if (!body) {
    return notFound();
  }

  return new NextResponse(body.transformToWebStream(), {
    headers: {
      "Content-Type": "application/pdf",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": inlinePdfDisposition(resume.displayName),
      ...(contentLength
        ? { "Content-Length": String(contentLength) }
        : {}),
      // Browsers can't be purged, so keep their copy short-lived. The CDN
      // holds it longer and is purged by tag whenever the resume changes.
      "Cache-Control": browserCacheControl,
      ETag: etag,
      "Vercel-CDN-Cache-Control": "public, max-age=86400",
      "Vercel-Cache-Tag": resumePdfCacheTag(slug),
    },
  });
}

function matchesEtag(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false;
  return ifNoneMatch
    .split(",")
    .map((tag) => tag.trim().replace(/^W\//, ""))
    .some((tag) => tag === "*" || tag === etag);
}

function notFound() {
  return new NextResponse("Not found", {
    status: 404,
    headers: { "Cache-Control": "private, no-store" },
  });
}
