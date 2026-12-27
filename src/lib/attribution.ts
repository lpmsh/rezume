/**
 * Server-side signup attribution.
 *
 * The proxy records the first marketing touch (`?ref`, UTM params, and the
 * external referrer hostname) in an httpOnly `rz_attr` cookie when a visitor
 * lands on `/` or `/signup`. That cookie survives the Google OAuth round-trip
 * and is persisted onto the User row when the slug is claimed, so signup
 * sources are queryable in the database, not only in Vercel Analytics.
 *
 * Edge/Node-safe: no Node-only imports, so it can run inside the proxy.
 */

export const ATTRIBUTION_COOKIE = "rz_attr";
export const ATTRIBUTION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const MAX_FIELD_LENGTH = 100;
const MAX_PATH_LENGTH = 200;

export type Attribution = {
  ref?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  landingPath?: string;
};

function clean(value: string | null | undefined, max = MAX_FIELD_LENGTH) {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

function externalReferrerHost(
  raw: string | null,
  requestHost: string,
): string | undefined {
  if (!raw) return undefined;
  try {
    const hostname = new URL(raw).hostname.toLowerCase();
    const bare = (h: string) => h.replace(/^www\./, "");
    if (bare(hostname) === bare(requestHost.split(":")[0].toLowerCase())) {
      return undefined;
    }
    return clean(hostname);
  } catch {
    return undefined;
  }
}

/**
 * Attribution signals carried by a request, or null when it has none (an
 * internal navigation with no ref/UTM params).
 */
export function attributionFromRequest(
  url: URL,
  referer: string | null,
  host: string,
): Attribution | null {
  const params = url.searchParams;
  const attribution: Attribution = {
    ref: clean(params.get("ref")),
    referrer: externalReferrerHost(referer, host),
    utmSource: clean(params.get("utm_source")),
    utmMedium: clean(params.get("utm_medium")),
    utmCampaign: clean(params.get("utm_campaign")),
  };
  const hasSignal = Object.values(attribution).some(Boolean);
  if (!hasSignal) return null;
  attribution.landingPath = clean(url.pathname, MAX_PATH_LENGTH);
  return attribution;
}

export function serializeAttribution(attribution: Attribution): string {
  return JSON.stringify(attribution);
}

export function parseAttribution(
  raw: string | undefined | null,
): Attribution | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const v = value as Record<string, unknown>;
    const str = (k: string, max?: number) =>
      typeof v[k] === "string" ? clean(v[k] as string, max) : undefined;
    return {
      ref: str("ref"),
      referrer: str("referrer"),
      utmSource: str("utmSource"),
      utmMedium: str("utmMedium"),
      utmCampaign: str("utmCampaign"),
      landingPath: str("landingPath", MAX_PATH_LENGTH),
    };
  } catch {
    return null;
  }
}
