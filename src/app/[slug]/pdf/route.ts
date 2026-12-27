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
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const version = request.nextUrl.searchParams.get("v");

  const resume = await prisma.resume.findFirst({
    where: { slug, namedSlug: null, isPublic: true, isPrimary: true },
    select: { r2Key: true, displayName: true, createdAt: true },
  });

  if (!resume || version !== String(resume.createdAt.getTime())) {
    return notFound();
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
      "Cache-Control": "public, max-age=60",
      "Vercel-CDN-Cache-Control": "public, max-age=86400",
      "Vercel-Cache-Tag": resumePdfCacheTag(slug),
    },
  });
}

function notFound() {
  return new NextResponse("Not found", {
    status: 404,
    headers: { "Cache-Control": "private, no-store" },
  });
}
