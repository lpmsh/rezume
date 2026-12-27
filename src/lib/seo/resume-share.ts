import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

/** What a shared resume link may reveal in link previews: the owner's name and tagline only. */
export interface ResumeShareCard {
  name: string;
  tagline?: string;
  /** Changes whenever the card's text changes, so link-preview caches refetch the image. */
  version: string;
}

const MAX_NAME = 60;
const MAX_TAGLINE = 120;

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const URL_LIKE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|dev|me|co|so|app|ai)\b)/i;
const PHONE = /(\d[\s().-]*){7,}/;

function clip(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Taglines are free text, so drop any that look like contact details. */
export function safeTagline(tagline: string | null | undefined): string | undefined {
  if (!tagline) return undefined;
  const text = clip(tagline, MAX_TAGLINE);
  if (!text || EMAIL.test(text) || URL_LIKE.test(text) || PHONE.test(text)) {
    return undefined;
  }
  return text;
}

/**
 * Preview data for a public primary resume, or null when the slug has no
 * public resume (private, deleted, or unknown), so callers fall back to the
 * generic Rezume card and never reveal anything about it.
 */
export async function getResumeShareCard(slug: string): Promise<ResumeShareCard | null> {
  const resume = await prisma.resume.findFirst({
    where: { slug, namedSlug: null, isPublic: true, isPrimary: true },
    select: { user: { select: { name: true, tagline: true } } },
  });
  if (!resume) return null;

  const name = clip(resume.user.name, MAX_NAME) || "Resume";
  const tagline = safeTagline(resume.user.tagline);
  const version = createHash("sha256")
    .update(`${name}\n${tagline ?? ""}`)
    .digest("hex")
    .slice(0, 10);

  return { name, tagline, version };
}
