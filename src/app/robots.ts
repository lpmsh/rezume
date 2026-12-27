import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/config";

/** App, auth, and API routes are non-public, so keep every crawler out of them. */
const PRIVATE_PATHS = ["/app", "/login", "/signup", "/api"];

/** Public marketing/content pages we want search and answer engines to read. */
const PUBLIC_PATHS = ["/", "/guides", "/about", "/llms.txt", "/llms-full.txt"];

/**
 * AI search, assistant, and training crawlers, named explicitly so the policy
 * is unambiguous (crawlers that match a named group ignore the `*` group).
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "meta-externalagent",
  "CCBot",
  "DuckAssistBot",
  "MistralAI-User",
  "cohere-ai",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Individual resume pages (`/[slug]`) opt out via per-page `noindex`.
        disallow: PRIVATE_PATHS,
      },
      {
        userAgent: AI_CRAWLERS,
        allow: PUBLIC_PATHS,
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
