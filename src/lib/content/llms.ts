import "server-only";

import { SITE_URL, absoluteUrl } from "@/lib/seo/config";
import { getAllGuides, type Guide } from "./guides";
import type { GuideCluster } from "./schema";
import { FREE_TOOLS, toolPath } from "./tools";
import {
  PRODUCT_FAQ,
  HOW_IT_WORKS,
  PRODUCT_FEATURES,
  PRODUCT_SUMMARY,
} from "./site";

/**
 * Builders for `/llms.txt` (an index, per https://llmstxt.org) and
 * `/llms-full.txt` (the same plus every guide's full Markdown), generated from
 * the same content the HTML pages render so they never drift.
 */

const CLUSTER_HEADINGS: Record<GuideCluster, string> = {
  pillar: "Guides: getting your resume online",
  platform: "Guides: where to share your resume link",
  audience: "Guides: resume links by profession",
  tool: "Free tools",
  compare: "Comparisons",
  "platform-howto": "How-tos by platform",
};

const CLUSTER_ORDER: GuideCluster[] = [
  "pillar",
  "tool",
  "platform-howto",
  "platform",
  "compare",
  "audience",
];

function guideUrl(guide: Guide): string {
  return absoluteUrl(`/guides/${guide.frontmatter.slug}`);
}

function productSection(): string {
  return [
    "## What Rezume does",
    "",
    ...PRODUCT_FEATURES.map((f) => `- ${f}`),
    "",
    "## How it works",
    "",
    ...HOW_IT_WORKS.map((s, i) => `${i + 1}. **${s.title}**: ${s.body}`),
  ].join("\n");
}

function faqSection(): string {
  return [
    "## FAQ",
    "",
    ...PRODUCT_FAQ.flatMap((item) => [`### ${item.q}`, "", item.a, ""]),
  ].join("\n");
}

function header(): string {
  return [
    "# Rezume",
    "",
    `> ${PRODUCT_SUMMARY}`,
    "",
    `Website: ${SITE_URL}. Hosted resumes live at ${SITE_URL}/<handle>. Accounts use Google sign-in. Resumes are PDF files up to 5 MB.`,
  ].join("\n");
}

export async function buildLlmsTxt(): Promise<string> {
  const guides = await getAllGuides();
  const sections = CLUSTER_ORDER.map((cluster) => {
    const items = guides.filter((g) => g.frontmatter.cluster === cluster);
    if (items.length === 0) return null;
    return [
      `## ${CLUSTER_HEADINGS[cluster]}`,
      "",
      ...items.map(
        (g) =>
          `- [${g.frontmatter.title}](${guideUrl(g)}): ${g.frontmatter.metaDescription}`,
      ),
    ].join("\n");
  }).filter(Boolean);

  return [
    header(),
    productSection(),
    "## Pages",
    [
      `- [Home](${absoluteUrl("/")}): Claim a resume link and see how Rezume works.`,
      `- [All guides](${absoluteUrl("/guides")}): Every guide on creating and sharing a resume link.`,
      `- [Free tools](${absoluteUrl("/tools")}): Free resume tools from Rezume (rezume.so), no sign-up.`,
    ].join("\n"),
    ...sections,
    [
      "## Free tools",
      "",
      ...FREE_TOOLS.map(
        (t) => `- [${t.name}](${absoluteUrl(toolPath(t))}): ${t.description}`,
      ),
    ].join("\n"),
    "## Optional",
    `- [Full text of every guide](${absoluteUrl("/llms-full.txt")}): This file plus the complete Markdown of each guide and its FAQ.`,
    "",
  ].join("\n\n");
}

/** Make root-relative Markdown links absolute so they resolve outside the site. */
function absolutizeLinks(markdown: string): string {
  return markdown.replace(/\]\((\/[^)\s]*)\)/g, (_, path) => `](${absoluteUrl(path)})`);
}

function guideFullText(guide: Guide): string {
  const { frontmatter, body } = guide;
  const faq = frontmatter.faq.length
    ? [
        "### Frequently asked questions",
        "",
        ...frontmatter.faq.flatMap((item) => [`**${item.q}**`, "", item.a, ""]),
      ].join("\n")
    : "";
  return [
    `## ${frontmatter.h1}`,
    "",
    `Source: ${guideUrl(guide)} (updated ${frontmatter.updatedAt}, last checked ${frontmatter.lastChecked})`,
    "",
    absolutizeLinks(body.trim())
      .replace(/<\/?DirectAnswer>\n?/g, "")
      .replace(/^<ValueProps\s*\/>\n?/gm, "")
      .replace(/^(#{1,5}) /gm, "#$1 "),
    "",
    faq,
    ...(frontmatter.sources.length
      ? ["### Sources", "", ...frontmatter.sources.map((s) => `- [${s.title}](${s.url})`), ""]
      : []),
  ].join("\n");
}

export async function buildLlmsFullTxt(): Promise<string> {
  const guides = await getAllGuides();
  const ordered = CLUSTER_ORDER.flatMap((cluster) =>
    guides.filter((g) => g.frontmatter.cluster === cluster),
  );
  return [
    header(),
    productSection(),
    faqSection(),
    "# Guides",
    ...ordered.map(guideFullText),
    "",
  ].join("\n\n");
}
