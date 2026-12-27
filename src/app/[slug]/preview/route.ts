import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getResumePreview } from "@/lib/r2";
import { resumePdfCacheTag } from "@/lib/pdf-cache";

/**
 * Page-1 image of a hosted resume, with the same rules as `/[slug]/pdf`: only
 * the current public primary resume, only at its own `?v=<createdAt>`, and the
 * same cache tag, so `purgeResumePdf` drops both. 404s are never cached, so an
 * image that is still being generated shows up as soon as it is stored.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const version = request.nextUrl.searchParams.get("v");

  const resume = await prisma.resume.findFirst({
    where: { slug, namedSlug: null, isPublic: true, isPrimary: true },
    select: { r2Key: true, createdAt: true },
  });

  if (!resume || version !== String(resume.createdAt.getTime())) {
    return notFound();
  }

  const preview = await getResumePreview(resume.r2Key);
  if (!preview?.body) {
    return notFound();
  }

  return new NextResponse(preview.body.transformToWebStream(), {
    headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      ...(preview.contentLength
        ? { "Content-Length": String(preview.contentLength) }
        : {}),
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
