import type { SafeFetchHop, SafeFetchResult } from "./safe-fetch";

export type Severity = "error" | "warning" | "ok" | "info";

export interface LinkCheckItem {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
}

export interface LinkCheckReport {
  inputUrl: string;
  finalUrl: string;
  status: number | null;
  verdict: "works" | "needs-attention" | "broken";
  summary: string;
  contentKind: "pdf" | "html" | "other" | "unknown";
  https: boolean;
  loadTimeMs: number | null;
  redirects: number;
  host: string | null;
  checks: LinkCheckItem[];
  fixes: string[];
}

type Host = "google" | "dropbox" | "onedrive" | "icloud" | null;

const HOST_LABEL: Record<Exclude<Host, null>, string> = {
  google: "Google Drive",
  dropbox: "Dropbox",
  onedrive: "OneDrive",
  icloud: "iCloud",
};

export function detectHost(hostname: string): Host {
  const h = hostname.toLowerCase();
  const is = (d: string) => h === d || h.endsWith(`.${d}`);
  if (is("drive.google.com") || is("docs.google.com") || is("accounts.google.com")) return "google";
  if (is("dropbox.com") || is("db.tt") || is("dropboxusercontent.com")) return "dropbox";
  if (
    is("onedrive.live.com") ||
    is("1drv.ms") ||
    is("sharepoint.com") ||
    is("login.live.com") ||
    is("login.microsoftonline.com")
  )
    return "onedrive";
  if (is("icloud.com")) return "icloud";
  return null;
}

/** Returns the provider whose sign-in or permission page the visitor ended up on, if any. */
export function detectLoginWall(finalUrl: URL, title: string, body: string): Exclude<Host, null> | null {
  const h = finalUrl.hostname.toLowerCase();
  const path = finalUrl.pathname.toLowerCase();
  if (h === "accounts.google.com") return "google";
  if (h === "login.live.com" || h === "login.microsoftonline.com") return "onedrive";
  if (h.endsWith("sharepoint.com") && path.includes("/_forms/")) return "onedrive";
  if ((h === "www.dropbox.com" || h === "dropbox.com") && path.startsWith("/login")) return "dropbox";
  if (h === "idmsa.apple.com" || h === "appleid.apple.com") return "icloud";
  const host = detectHost(h);
  if (host === "google" && /you need (access|permission)|request access/i.test(`${title} ${body}`)) return "google";
  if (host === "dropbox" && /sign in to dropbox|log in to dropbox/i.test(title)) return "dropbox";
  return null;
}

function pageTitle(html: string): string {
  const match = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return match ? match[1].replace(/\s+/g, " ").trim() : "";
}

export function detectContentKind(contentType: string | undefined, body: Buffer): LinkCheckReport["contentKind"] {
  const type = (contentType ?? "").toLowerCase();
  if (type.includes("application/pdf") || body.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (type.includes("text/html") || type.includes("application/xhtml")) return "html";
  if (!type && body.length === 0) return "unknown";
  return "other";
}

const LOGIN_FIX: Record<Exclude<Host, null>, string> = {
  google:
    "In Google Drive, open the file, click Share, and under General access choose \"Anyone with the link\" with the role Viewer. Then copy the link again.",
  dropbox:
    "In Dropbox, click Share on the file, set the link to \"Anyone with this link can view\", and copy a fresh link. Team-only links ask recruiters to sign in.",
  onedrive:
    "In OneDrive, select the file, click Share, change the link setting to \"Anyone\" (can view), and copy the new link. Links limited to \"People in your organization\" or specific people require a Microsoft sign-in.",
  icloud:
    "In iCloud Drive, open Share options for the file and set Who can access to \"Anyone with the link\", with permission View only.",
};

function msLabel(ms: number): string {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}

export function analyzeFetch(input: URL, result: SafeFetchResult): LinkCheckReport {
  const finalUrl = new URL(result.url);
  const contentType = String(result.headers["content-type"] ?? "");
  const isHtmlish = /html|text/i.test(contentType) || !contentType;
  const text = isHtmlish ? result.body.toString("utf8") : "";
  const title = pageTitle(text);
  const host = detectHost(input.hostname) ?? detectHost(finalUrl.hostname);
  const kind = detectContentKind(contentType, result.body);
  const redirects = result.hops.length - 1;
  const checks: LinkCheckItem[] = [];
  const fixes: string[] = [];

  const wall = detectLoginWall(finalUrl, title, text.slice(0, 200_000));
  const dropboxInvalid = host === "dropbox" && /invalid link|link (was|has been) (deleted|disabled)/i.test(title);

  if (wall) {
    checks.push({
      id: "login-wall",
      severity: "error",
      title: `${HOST_LABEL[wall]} asks for a sign-in or permission`,
      detail: `A recruiter who isn't signed in to your account lands on a ${HOST_LABEL[wall]} sign-in or "request access" page instead of your resume.`,
    });
    fixes.push(LOGIN_FIX[wall]);
  } else if (result.status === 404 || result.status === 410 || dropboxInvalid) {
    checks.push({
      id: "not-found",
      severity: "error",
      title: "The page doesn't exist",
      detail: dropboxInvalid
        ? "Dropbox says this shared link is invalid or was deleted."
        : `The server answered ${result.status} Not Found. The file may have been deleted or moved, or the link was copied incompletely.`,
    });
    fixes.push("Open the file in its app, create a new share link, and paste the full link (check nothing was cut off at the end).");
  } else if (result.status === 401 || result.status === 403) {
    checks.push({
      id: "forbidden",
      severity: "error",
      title: "Access is denied",
      detail: `The server answered ${result.status}, so visitors without permission can't open it.`,
    });
    fixes.push("Make the file viewable by anyone with the link, or host the PDF somewhere public.");
  } else if (result.status >= 500) {
    checks.push({
      id: "server-error",
      severity: "error",
      title: "The server returned an error",
      detail: `The site answered ${result.status}. It may be down right now, or the link is broken on their side.`,
    });
    fixes.push("Try again in a few minutes. If it keeps failing, move your resume to a host that stays up.");
  } else if (result.status >= 400) {
    checks.push({
      id: "client-error",
      severity: "error",
      title: `The page returned ${result.status}`,
      detail: "Visitors get an error page instead of your resume.",
    });
    fixes.push("Open the link in a private window to see what recruiters see, then generate a new share link.");
  } else if (result.status >= 200 && result.status < 300) {
    checks.push({
      id: "reachable",
      severity: "ok",
      title: "The link opens without signing in",
      detail: `It loaded with status ${result.status}${redirects > 0 ? ` after ${redirects} redirect${redirects === 1 ? "" : "s"}` : ""}, with no sign-in page.`,
    });
  }

  if (finalUrl.protocol === "https:") {
    checks.push({ id: "https", severity: "ok", title: "Uses HTTPS", detail: "Browsers show it as secure." });
  } else {
    checks.push({
      id: "https",
      severity: "warning",
      title: "Not HTTPS",
      detail: "Browsers label http:// pages \"Not secure\", and some company networks block them.",
    });
    fixes.push("Share an https:// link. Most hosts serve the same page over https.");
  }

  const blocked = checks.some((c) => c.severity === "error");
  if (!blocked && result.status >= 200 && result.status < 300) {
    if (kind === "pdf") {
      checks.push({ id: "format", severity: "ok", title: "Opens as a PDF", detail: "The link serves the PDF file directly." });
    } else if (kind === "html") {
      checks.push({
        id: "format",
        severity: "info",
        title: "Opens as a web page",
        detail: host
          ? `It opens in the ${HOST_LABEL[host]} viewer, which works but shows ${HOST_LABEL[host]} branding and sign-in prompts around your resume.`
          : `It opens a web page${title ? ` titled "${title.slice(0, 80)}"` : ""}. Make sure that's your resume and not a landing or error page.`,
      });
    } else {
      checks.push({
        id: "format",
        severity: "warning",
        title: "Unusual file type",
        detail: `It serves ${contentType || "an unknown type"}, which may download instead of opening in the browser.`,
      });
      fixes.push("Export your resume as a PDF and share a link that opens it in the browser.");
    }
  }

  if (host === "icloud" && !wall) {
    checks.push({
      id: "icloud",
      severity: "info",
      title: "iCloud links can't be fully checked",
      detail: "iCloud Drive pages load your file with JavaScript, so this tool can't confirm sharing is on. Open the link in a private window to make sure.",
    });
  }

  const loadTimeMs = result.totalMs;
  if (loadTimeMs > 4000) {
    checks.push({
      id: "speed",
      severity: "warning",
      title: `Slow to load (${msLabel(loadTimeMs)})`,
      detail: "Recruiters often open links on phones; anything over a few seconds risks being closed.",
    });
    fixes.push("Use a faster host, or shrink the PDF (export at lower image quality; aim for under 2 MB).");
  } else {
    checks.push({ id: "speed", severity: "ok", title: `Loaded in ${msLabel(loadTimeMs)}`, detail: "Fast enough for phones and slow networks." });
  }

  if (redirects >= 3) {
    checks.push({
      id: "redirects",
      severity: "info",
      title: `${redirects} redirects`,
      detail: "Each redirect adds delay; link shorteners and trackers can also be blocked by company filters.",
    });
  }

  const hasError = checks.some((c) => c.severity === "error");
  const hasWarning = checks.some((c) => c.severity === "warning");
  const verdict = hasError ? "broken" : hasWarning ? "needs-attention" : "works";
  const summary = hasError
    ? "Recruiters probably can't open this link."
    : hasWarning
      ? "The link opens, but a few things could stop some recruiters."
      : "The link opens for anyone, no sign-in needed.";

  return {
    inputUrl: input.toString(),
    finalUrl: finalUrl.toString(),
    status: result.status,
    verdict,
    summary,
    contentKind: kind,
    https: finalUrl.protocol === "https:",
    loadTimeMs,
    redirects,
    host: host ? HOST_LABEL[host] : null,
    checks,
    fixes,
  };
}

export function failureReport(input: URL, message: string, hops: SafeFetchHop[]): LinkCheckReport {
  const last = hops[hops.length - 1];
  return {
    inputUrl: input.toString(),
    finalUrl: last?.location ?? last?.url ?? input.toString(),
    status: null,
    verdict: "broken",
    summary: "Recruiters probably can't open this link.",
    contentKind: "unknown",
    https: input.protocol === "https:",
    loadTimeMs: null,
    redirects: Math.max(0, hops.length),
    host: detectHost(input.hostname) ? HOST_LABEL[detectHost(input.hostname)!] : null,
    checks: [{ id: "unreachable", severity: "error", title: "The link didn't load", detail: message }],
    fixes: [
      "Open the link in a private (incognito) window on your phone. If it fails there too, copy a fresh link from where the file is hosted.",
    ],
  };
}
