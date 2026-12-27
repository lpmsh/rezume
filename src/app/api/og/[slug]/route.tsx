import { resumeOgImageResponse } from "@/lib/seo/og";
import { getResumeShareCard } from "@/lib/seo/resume-share";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const card = await getResumeShareCard(slug).catch((e) => {
    console.error("OG resume lookup failed:", e);
    return null;
  });

  return resumeOgImageResponse(
    card ? { name: card.name, tagline: card.tagline, url: `rezume.so/${slug}` } : null,
  );
}
