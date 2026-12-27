import type { SitemapRoute } from "@/lib/seo/sitemap";

export interface FreeTool {
  slug: string;
  name: string;
  description: string;
}

/** Free tools listed on the `/tools` hub and in `/llms.txt`. */
export const FREE_TOOLS: FreeTool[] = [
  {
    slug: "resume-qr-code",
    name: "Resume QR code generator",
    description:
      "Turn any resume link into a QR code for a printed resume or business card. Free, no sign-up.",
  },
  {
    slug: "resume-link-checker",
    name: "Resume link checker",
    description:
      "Check whether recruiters can open your resume link, or if it asks for access, 404s, or loads slowly.",
  },
];

export function toolPath(tool: FreeTool): string {
  return `/tools/${tool.slug}`;
}

export function toolSitemapRoutes(): SitemapRoute[] {
  return [{ path: "/tools", changeFrequency: "monthly", priority: 0.6 }];
}
