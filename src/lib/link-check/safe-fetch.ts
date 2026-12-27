import { BlockList, isIP } from "node:net";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";

/**
 * Outbound fetch for user-supplied URLs (the resume link checker). Guards:
 * - http/https only, default ports only, no credentials in the URL
 * - every hostname is resolved and every resolved address must be public
 *   unicast; the socket connects to the address that was checked, so DNS
 *   rebinding between check and connect is not possible
 * - redirects are followed manually and each hop is re-validated
 * - caps on redirects, response bytes, and total time; nothing is stored
 */

const BLOCKED = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  BLOCKED.addSubnet(net, prefix, "ipv4");
}
// IPv6 outside 2000::/3 (loopback, mapped/translated IPv4, ULA, link-local,
// multicast) is rejected before this list; these are the special-purpose
// ranges inside it.
for (const [net, prefix] of [
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
] as const) {
  BLOCKED.addSubnet(net, prefix, "ipv6");
}

const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".home.arpa", ".lan"];

/** True when an IP literal is not a public unicast address (or isn't an IP at all). */
export function isBlockedAddress(address: string): boolean {
  const ip = address.replace(/^\[|\]$/g, "").split("%")[0];
  const family = isIP(ip);
  if (family === 4) return BLOCKED.check(ip, "ipv4");
  if (family === 6) {
    const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (mapped) return true;
    if (!/^[23]/i.test(ip)) return true;
    return BLOCKED.check(ip, "ipv6");
  }
  return true;
}

export class UnsafeUrlError extends Error {}

/** Parse and validate a user-entered URL. Accepts "rezume.so/jane" by assuming https. */
export function parsePublicUrl(input: string): URL {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 2048) throw new UnsafeUrlError("Enter a web address.");
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new UnsafeUrlError("That doesn't look like a web address.");
  }
  assertSafeUrl(url);
  return url;
}

/** Throws UnsafeUrlError unless the URL is http(s), default port, no userinfo, public-looking host. */
export function assertSafeUrl(url: URL, extraPorts: readonly number[] = []): void {
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new UnsafeUrlError("Only http:// and https:// links can be checked.");
  }
  if (url.username || url.password) {
    throw new UnsafeUrlError("Links with a username or password can't be checked.");
  }
  if (url.port !== "" && !extraPorts.includes(Number(url.port))) {
    throw new UnsafeUrlError("Links with a custom port can't be checked.");
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (isIP(host.replace(/^\[|\]$/g, ""))) {
    if (isBlockedAddress(host)) throw new UnsafeUrlError("That address is private and can't be checked.");
    return;
  }
  if (
    !host.includes(".") ||
    host === "localhost" ||
    BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  ) {
    throw new UnsafeUrlError("That address is private and can't be checked.");
  }
}

export type LookupFn = (
  hostname: string,
  options: { all: true },
  callback: (err: NodeJS.ErrnoException | null, addresses: LookupAddress[]) => void,
) => void;

const defaultLookup: LookupFn = (hostname, options, callback) =>
  dnsLookup(hostname, options, callback);

/**
 * A `lookup` for http.request that resolves every address and fails if any of
 * them is blocked, then hands the first checked address to the socket.
 */
export function createSafeLookup(
  resolve: LookupFn = defaultLookup,
  isBlocked: (address: string) => boolean = isBlockedAddress,
) {
  return (
    hostname: string,
    options: { all?: boolean },
    callback: (...args: unknown[]) => void,
  ) => {
    resolve(hostname, { all: true }, (err, addresses) => {
      if (err) return callback(err);
      if (!addresses?.length) return callback(new UnsafeUrlError("The domain has no address."));
      if (addresses.some((a) => isBlocked(a.address))) {
        return callback(new UnsafeUrlError("That address is private and can't be checked."));
      }
      if (options?.all) return callback(null, addresses);
      callback(null, addresses[0].address, addresses[0].family);
    });
  };
}

export interface SafeFetchOptions {
  maxRedirects?: number;
  maxBytes?: number;
  timeoutMs?: number;
  /** Test seam: DNS resolver. */
  resolve?: LookupFn;
  /** Test seam: address policy. Production always uses isBlockedAddress. */
  isBlocked?: (address: string) => boolean;
  /** Test seam: non-default ports to accept (the local test server's port). */
  allowPorts?: readonly number[];
}

export interface SafeFetchHop {
  url: string;
  status: number;
  location?: string;
}

export interface SafeFetchResult {
  url: string;
  status: number;
  headers: http.IncomingHttpHeaders;
  body: Buffer;
  truncated: boolean;
  hops: SafeFetchHop[];
  timeToFirstByteMs: number;
  totalMs: number;
}

export class SafeFetchError extends Error {
  constructor(
    message: string,
    readonly code: "unsafe" | "timeout" | "too_many_redirects" | "network",
    readonly hops: SafeFetchHop[] = [],
  ) {
    super(message);
  }
}

const USER_AGENT =
  "Mozilla/5.0 (compatible; RezumeLinkChecker/1.0; +https://rezume.so/tools/resume-link-checker)";

/** GET a user-supplied URL with every hop guarded. Reads at most `maxBytes` of the final body. */
export async function safeFetch(input: URL, options: SafeFetchOptions = {}): Promise<SafeFetchResult> {
  const {
    maxRedirects = 5,
    maxBytes = 1024 * 1024,
    timeoutMs = 10_000,
    resolve,
    isBlocked = isBlockedAddress,
    allowPorts = [],
  } = options;
  const lookup = createSafeLookup(resolve, isBlocked);
  const started = Date.now();
  const deadline = started + timeoutMs;
  const hops: SafeFetchHop[] = [];
  let url = input;

  for (let redirects = 0; ; redirects++) {
    try {
      assertSafeUrl(url, allowPorts);
      const literal = url.hostname.replace(/^\[|\]$/g, "");
      if (isIP(literal) && isBlocked(literal)) {
        throw new UnsafeUrlError("That address is private and can't be checked.");
      }
    } catch (err) {
      if (err instanceof UnsafeUrlError) throw new SafeFetchError(err.message, "unsafe", hops);
      throw err;
    }

    const res = await requestOnce(url, lookup, deadline, maxBytes, hops);
    const location = res.headers.location;
    if (res.status >= 300 && res.status < 400 && location) {
      hops.push({ url: url.toString(), status: res.status, location });
      if (redirects >= maxRedirects) {
        throw new SafeFetchError("The link redirects too many times.", "too_many_redirects", hops);
      }
      try {
        url = new URL(location, url);
      } catch {
        throw new SafeFetchError("The link redirects to an invalid address.", "network", hops);
      }
      continue;
    }
    hops.push({ url: url.toString(), status: res.status });
    return { ...res, url: url.toString(), hops, totalMs: Date.now() - started };
  }
}

function requestOnce(
  url: URL,
  lookup: ReturnType<typeof createSafeLookup>,
  deadline: number,
  maxBytes: number,
  hops: SafeFetchHop[],
): Promise<Omit<SafeFetchResult, "url" | "hops" | "totalMs">> {
  const remaining = deadline - Date.now();
  if (remaining <= 0) {
    return Promise.reject(new SafeFetchError("The link took too long to respond.", "timeout", hops));
  }
  const started = Date.now();
  const client = url.protocol === "https:" ? https : http;

  return new Promise((resolvePromise, reject) => {
    let settled = false;
    const fail = (err: SafeFetchError) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      req.destroy();
      reject(err);
    };

    const req = client.request(
      url,
      {
        method: "GET",
        lookup: lookup as unknown as typeof dnsLookup,
        agent: false,
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8",
          "accept-encoding": "identity",
          "accept-language": "en-US,en;q=0.9",
        },
      },
      (res) => {
        const timeToFirstByteMs = Date.now() - started;
        const status = res.statusCode ?? 0;
        const isRedirect = status >= 300 && status < 400 && !!res.headers.location;
        const chunks: Buffer[] = [];
        let size = 0;
        let truncated = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          res.destroy();
          resolvePromise({
            status,
            headers: res.headers,
            body: Buffer.concat(chunks),
            truncated,
            timeToFirstByteMs,
          });
        };
        if (isRedirect) return finish();
        res.on("data", (chunk: Buffer) => {
          const room = maxBytes - size;
          if (chunk.length >= room) {
            chunks.push(chunk.subarray(0, room));
            size = maxBytes;
            truncated = true;
            return finish();
          }
          chunks.push(chunk);
          size += chunk.length;
        });
        res.on("end", finish);
        res.on("error", () => fail(new SafeFetchError("The connection was interrupted.", "network", hops)));
      },
    );

    const timer = setTimeout(
      () => fail(new SafeFetchError("The link took too long to respond.", "timeout", hops)),
      remaining,
    );

    req.on("error", (err) => {
      if (err instanceof UnsafeUrlError) return fail(new SafeFetchError(err.message, "unsafe", hops));
      const code = (err as NodeJS.ErrnoException).code;
      const message =
        code === "ENOTFOUND" || code === "EAI_AGAIN"
          ? "That domain doesn't exist or can't be found."
          : code?.startsWith("ERR_TLS") || code?.includes("CERT")
            ? "The site's HTTPS certificate is invalid."
            : "The site couldn't be reached.";
      fail(new SafeFetchError(message, "network", hops));
    });
    req.end();
  });
}
