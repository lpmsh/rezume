import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { preload } from "react-dom";
import { ResumeViewer } from "./resume-viewer-loader";
import { ViewBeacon } from "./view-beacon";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { getResumeShareCard } from "@/lib/seo/resume-share";
import { ResumeFooterCta } from "@/components/resume-footer-cta";
import { showsAttribution } from "@/lib/plan";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const card = await getResumeShareCard(slug);

  // Hosted resumes are private to each user, so keep them out of search.
  if (!card) {
    return buildMetadata({ title: "Resume", noindex: true });
  }

  return buildMetadata({
    title: `${card.name} | Resume`,
    absoluteTitle: true,
    description: card.tagline ?? `View ${card.name}'s resume on Rezume.`,
    canonical: `/${slug}`,
    image: `/api/og/${slug}?v=${card.version}`,
    ogType: "profile",
    noindex: true,
  });
}

export default async function PublicResumePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const resume = await prisma.resume.findFirst({
    where: { slug, namedSlug: null, isPublic: true, isPrimary: true },
    include: { user: { select: { plan: true } } },
  });

  if (!resume) {
    notFound();
  }

  // Serve the PDF from a CDN-cacheable URL rather than inlining it as a
  // multi-MB base64 data URL in the HTML. Versioned by createdAt, which is
  // fixed per resume, so a new primary gets a new URL and the old one 404s.
  const pdfUrl = `/${slug}/pdf?v=${resume.createdAt.getTime()}`;

  // Start the PDF download with the HTML instead of after the viewer JS and
  // pdf.js worker load. crossOrigin "anonymous" matches pdf.js's fetch (cors,
  // same-origin credentials) so the viewer reuses this response.
  preload(pdfUrl, { as: "fetch", crossOrigin: "anonymous" });

  return (
    <div className="flex h-dvh flex-col">
      <ViewBeacon slug={slug} />
      <div className="flex min-h-0 flex-1 flex-col">
        <ResumeViewer
          pdfUrl={pdfUrl}
          displayName={resume.displayName}
          resumeId={resume.id}
        />
      </div>
      {showsAttribution(resume.user.plan) && <ResumeFooterCta />}
    </div>
  );
}
