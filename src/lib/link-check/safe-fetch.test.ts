import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import http from "node:http";
import type { AddressInfo } from "node:net";
import {
  SafeFetchError,
  UnsafeUrlError,
  createSafeLookup,
  isBlockedAddress,
  parsePublicUrl,
  safeFetch,
  type LookupFn,
} from "./safe-fetch";

describe("isBlockedAddress", () => {
  test.each([
    "127.0.0.1",
    "127.10.20.30",
    "0.0.0.0",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "100.100.100.200",
    "198.18.0.1",
    "224.0.0.1",
    "255.255.255.255",
    "::",
    "::1",
    "[::1]",
    "::ffff:127.0.0.1",
    "::ffff:169.254.169.254",
    "::ffff:7f00:1",
    "fe80::1",
    "fe80::1%eth0",
    "fc00::1",
    "fd00:ec2::254",
    "ff02::1",
    "64:ff9b::a9fe:a9fe",
    "2002:7f00:1::",
    "2001:db8::1",
    "not-an-ip",
  ])("blocks %s", (ip) => {
    expect(isBlockedAddress(ip)).toBe(true);
  });

  test.each(["8.8.8.8", "1.1.1.1", "76.76.21.21", "172.32.0.1", "2606:4700:4700::1111", "2a00:1450:4001::200e"])(
    "allows public %s",
    (ip) => {
      expect(isBlockedAddress(ip)).toBe(false);
    },
  );
});

describe("parsePublicUrl", () => {
  test("adds https to bare domains", () => {
    expect(parsePublicUrl("rezume.so/jane").toString()).toBe("https://rezume.so/jane");
  });

  test.each([
    "file:///etc/passwd",
    "ftp://example.com/resume.pdf",
    "gopher://example.com",
    "javascript:alert(1)",
    "http://localhost/",
    "http://foo.localhost/",
    "http://printer.local/",
    "http://metadata.google.internal/computeMetadata/v1/",
    "http://127.0.0.1/",
    "http://2130706433/",
    "http://0x7f.0.0.1/",
    "http://017700000001/",
    "http://169.254.169.254/latest/meta-data/",
    "http://[::1]/",
    "http://[::ffff:127.0.0.1]/",
    "http://10.0.0.1/",
    "http://intranet/",
    "https://user:pass@example.com/",
    "https://example.com:8443/",
    "http://example.com:22/",
    "",
  ])("rejects %s", (input) => {
    expect(() => parsePublicUrl(input)).toThrow(UnsafeUrlError);
  });
});

function fakeResolver(map: Record<string, string[]>): LookupFn {
  return (hostname, _options, callback) => {
    const ips = map[hostname];
    if (!ips) {
      const err = Object.assign(new Error("not found"), { code: "ENOTFOUND" });
      return callback(err, []);
    }
    callback(
      null,
      ips.map((address) => ({ address, family: address.includes(":") ? 6 : 4 })),
    );
  };
}

describe("createSafeLookup", () => {
  const run = (map: Record<string, string[]>, host: string) =>
    new Promise<{ err: unknown; address?: unknown }>((resolve) => {
      createSafeLookup(fakeResolver(map))(host, {}, (err, address) => resolve({ err, address }));
    });

  test("passes public addresses through", async () => {
    const { err, address } = await run({ "example.com": ["93.184.215.14"] }, "example.com");
    expect(err).toBeNull();
    expect(address).toBe("93.184.215.14");
  });

  test("rejects a domain that resolves to a private address", async () => {
    const { err } = await run({ "evil.example": ["10.0.0.5"] }, "evil.example");
    expect(err).toBeInstanceOf(UnsafeUrlError);
  });

  test("rejects when any of several addresses is private", async () => {
    const { err } = await run({ "mixed.example": ["93.184.215.14", "169.254.169.254"] }, "mixed.example");
    expect(err).toBeInstanceOf(UnsafeUrlError);
  });

  test("rejects IPv6 loopback answers", async () => {
    const { err } = await run({ "v6.example": ["::1"] }, "v6.example");
    expect(err).toBeInstanceOf(UnsafeUrlError);
  });
});

describe("safeFetch", () => {
  // A local server stands in for a public site. "public.test" resolves to it,
  // and the test policy allows only that loopback address; every other
  // address keeps the production policy.
  let server: http.Server;
  let port = 0;
  let hits: string[] = [];

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      hits.push(req.url ?? "");
      const path = req.url ?? "/";
      if (path === "/ok") {
        res.writeHead(200, { "content-type": "application/pdf" });
        return res.end("%PDF-1.7 hello");
      }
      if (path === "/to-private") {
        res.writeHead(302, { location: "http://internal.test/secret" });
        return res.end();
      }
      if (path === "/to-metadata") {
        res.writeHead(301, { location: "http://169.254.169.254/latest/meta-data/" });
        return res.end();
      }
      if (path === "/to-file") {
        res.writeHead(302, { location: "file:///etc/passwd" });
        return res.end();
      }
      if (path === "/to-port") {
        res.writeHead(302, { location: "http://public.test:6379/" });
        return res.end();
      }
      if (path.startsWith("/loop")) {
        res.writeHead(302, { location: `/loop${hits.length}` });
        return res.end();
      }
      if (path === "/big") {
        res.writeHead(200, { "content-type": "text/html" });
        return res.end("x".repeat(50_000));
      }
      if (path === "/slow") {
        setTimeout(() => res.end("late"), 2_000);
        return;
      }
      res.writeHead(404);
      res.end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    port = (server.address() as AddressInfo).port;
  });

  afterAll(() => {
    server.close();
  });

  const resolve = fakeResolver({ "public.test": ["127.0.0.1"], "internal.test": ["10.0.0.7"] });
  const isBlocked = (ip: string) => ip !== "127.0.0.1" && isBlockedAddress(ip);

  const at = (path: string) => {
    const url = new URL(`http://public.test${path}`);
    url.port = String(port);
    return url;
  };

  const opts = { resolve, isBlocked, allowPorts: [] as number[] };
  beforeAll(() => {
    opts.allowPorts = [port];
  });

  test("fetches a public URL", async () => {
    const res = await safeFetch(at("/ok"), opts);
    expect(res.status).toBe(200);
    expect(res.body.toString()).toStartWith("%PDF-");
  });

  test("refuses a redirect to a host that resolves privately, without connecting", async () => {
    hits = [];
    const err = await safeFetch(at("/to-private"), opts).catch((e) => e);
    expect(err).toBeInstanceOf(SafeFetchError);
    expect(err.code).toBe("unsafe");
    expect(hits).toEqual(["/to-private"]);
  });

  test("refuses a redirect to the cloud metadata IP", async () => {
    const err = await safeFetch(at("/to-metadata"), opts).catch((e) => e);
    expect(err).toBeInstanceOf(SafeFetchError);
    expect(err.code).toBe("unsafe");
  });

  test("refuses a redirect to a non-http scheme", async () => {
    const err = await safeFetch(at("/to-file"), opts).catch((e) => e);
    expect(err.code).toBe("unsafe");
  });

  test("refuses a redirect to a non-default port", async () => {
    const err = await safeFetch(at("/to-port"), { resolve, isBlocked, allowPorts: [port] }).catch((e) => e);
    expect(err.code).toBe("unsafe");
  });

  test("caps redirects", async () => {
    hits = [];
    const err = await safeFetch(at("/loop"), { ...opts, maxRedirects: 3 }).catch((e) => e);
    expect(err.code).toBe("too_many_redirects");
    expect(hits.length).toBe(4);
  });

  test("caps the response size", async () => {
    const res = await safeFetch(at("/big"), { ...opts, maxBytes: 1_000 });
    expect(res.body.length).toBe(1_000);
    expect(res.truncated).toBe(true);
  });

  test("times out slow responses", async () => {
    const err = await safeFetch(at("/slow"), { ...opts, timeoutMs: 200 }).catch((e) => e);
    expect(err.code).toBe("timeout");
  });

  test("refuses loopback under the production policy", async () => {
    const err = await safeFetch(at("/ok"), { resolve, allowPorts: [port] }).catch((e) => e);
    expect(err.code).toBe("unsafe");
  });
});
