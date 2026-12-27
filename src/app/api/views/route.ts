import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { trackView } from "@/lib/view-counter";

/**
 * Records a view of a public resume, sent by ViewBeacon on /[slug].
 *
 * The client supplies only the slug and `document.referrer` (this request's own
 * Referer is the resume page). Everything else comes from the request itself.
 * Always answers 204, so it never says whether a view counted or a slug exists.
 */
export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204 });

  // Other sites must not be able to record views through their visitors.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return done;

  const body = await request.json().catch(() => null);
  const slug = body?.slug;
  const referrer = body?.referrer;
  if (typeof slug !== "string") return done;

  const [resume, session] = await Promise.all([
    prisma.resume.findFirst({
      where: { slug, namedSlug: null, isPublic: true, isPrimary: true },
      select: { id: true, userId: true },
    }),
    auth.api.getSession({ headers: request.headers }).catch(() => null),
  ]);
  if (!resume) return done;

  await trackView({
    resumeId: resume.id,
    ownerId: resume.userId,
    viewerUserId: session?.user?.id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "",
    userAgent: request.headers.get("user-agent") ?? "",
    referrer: typeof referrer === "string" ? referrer : "",
    host: request.headers.get("host") ?? "rezume.so",
  }).catch((error) => {
    console.error("trackView failed", error);
  });

  return done;
}
