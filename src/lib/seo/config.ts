/**
 * Site-wide SEO configuration. Single source of truth for the canonical base
 * URL, brand strings, and default metadata. Per-page values are layered on top
 * of these defaults via `buildMetadata()`.
 */

/**
 * Canonical origin used for absolute URLs (canonical tags, OG images, sitemap).
 * Includes the `www` host to match the production deployment. No trailing slash.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL ?? "https://www.rezume.so"
).replace(/\/$/, "");

export const SITE_NAME = "Rezume";

/** Used for the title template suffix, e.g. "Pricing | Rezume". */
export const SITE_TITLE_SEPARATOR = "|";

export const DEFAULT_TITLE = "Rezume | Your resume, one link";

export const DEFAULT_DESCRIPTION =
  "Rezume (rezume.so) is free: upload a PDF, get rezume.so/yourname, see how many views it gets. Update your resume anytime, the link never changes.";

/** Twitter/X handle for the site, including the leading @. */
export const TWITTER_HANDLE = "@lmon_25";

/** Byline author for guide pages. First name only, linked to his X profile. */
export const GUIDE_AUTHOR = {
  name: "Liam",
  url: `https://x.com/${TWITTER_HANDLE.replace(/^@/, "")}`,
} as const;

/**
 * Google Search Console verification token. Set `GOOGLE_SITE_VERIFICATION` to
 * the `content` value from GSC's "HTML tag" verification method to emit the
 * `<meta name="google-site-verification">` tag. Optional. Left unset, no tag
 * is rendered (use DNS verification instead). See the README.
 */
export const GOOGLE_SITE_VERIFICATION =
  process.env.GOOGLE_SITE_VERIFICATION || undefined;

/** Theme color used for the brand mark in OG images. */
export const BRAND_COLOR = "#8b5cf6";

/**
 * Resolve a path (or absolute URL) against the canonical site origin.
 * Returns an absolute URL string with no double slashes.
 */
export function absoluteUrl(pathOrUrl: string = "/"): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${path}`;
}
