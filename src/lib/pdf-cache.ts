import { dangerouslyDeleteByTag } from "@vercel/functions";

/**
 * Every cached `/[slug]/pdf` response carries this tag, whatever its `?v`,
 * so one purge drops every version the CDN holds for a slug.
 */
export function resumePdfCacheTag(slug: string): string {
  return `resume-pdf-${slug}`;
}

/**
 * Hard-delete the CDN copies of a slug's PDF. Call after anything that changes
 * what `/[slug]/pdf` should serve: delete, primary switch, rename, or a
 * visibility change. Deletes rather than invalidates, because an invalidated
 * entry is still served once (stale) while it revalidates.
 *
 * Failures are logged, not thrown: the mutation already succeeded, and the
 * route's `?v` check plus the CDN TTL still bound staleness.
 */
export async function purgeResumePdf(slug: string): Promise<void> {
  try {
    await dangerouslyDeleteByTag(resumePdfCacheTag(slug));
  } catch (error) {
    console.error("Failed to purge resume PDF cache", { slug, error });
  }
}
