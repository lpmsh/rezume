import type { MetadataRoute } from "next";
import { getSitemapEntries, registerSitemapSource } from "@/lib/seo/sitemap";
import { guideSitemapRoutes } from "@/lib/content/guides";
import { toolSitemapRoutes } from "@/lib/content/tools";

// Register guide pages (index + every content file) as a sitemap source.
registerSitemapSource(guideSitemapRoutes);
registerSitemapSource(toolSitemapRoutes);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return getSitemapEntries();
}
