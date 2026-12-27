import { createHash } from "crypto";
import { redis } from "./redis";
import { prisma } from "./prisma";

const BOT_PATTERNS = [
  "googlebot",
  "bingbot",
  "slurp",
  "duckduckbot",
  "baiduspider",
  "yandexbot",
  "sogou",
  "facebookexternalhit",
  "twitterbot",
  "linkedinbot",
  "whatsapp",
  "telegrambot",
  "bot",
  "crawler",
  "spider",
  "headlesschrome",
];

function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

function isBot(userAgent: string): boolean {
  const ua = userAgent.toLowerCase();
  return BOT_PATTERNS.some((pattern) => ua.includes(pattern));
}

function parseReferrer(raw: string, requestHost: string): string {
  if (!raw) return "direct";
  try {
    const url = new URL(raw);
    if (url.hostname === requestHost || url.hostname === `www.${requestHost}`) {
      return "direct";
    }
    return url.hostname;
  } catch {
    return "direct";
  }
}

export async function trackView({
  resumeId,
  ownerId,
  viewerUserId,
  ip,
  userAgent,
  referrer,
  host,
}: {
  resumeId: string;
  ownerId: string;
  viewerUserId?: string;
  ip: string;
  userAgent: string;
  referrer: string;
  host: string;
}) {
  // Skip owner views
  if (viewerUserId && viewerUserId === ownerId) return;

  // Skip bot views
  if (isBot(userAgent)) return;

  const ipHash = hashIp(ip);
  const key = `view:${resumeId}:${ipHash}`;

  // Claim the key with a 24h TTL. NX makes the check and set one step, so
  // simultaneous requests can't each count.
  const claimed = await redis.set(key, 1, { ex: 86400, nx: true });
  if (!claimed) return;

  // Increment view count and create view record
  await Promise.all([
    prisma.resume.update({
      where: { id: resumeId },
      data: { viewCount: { increment: 1 } },
    }),
    prisma.resumeView.create({
      data: {
        resumeId,
        ipHash,
        userAgent: userAgent.slice(0, 500),
        referrer: parseReferrer(referrer, host).slice(0, 500),
      },
    }),
  ]);
}
