// Submits the public sitemap URLs to IndexNow (Bing, Yandex, Seznam, Naver, Yep).
//
// Dry run by default: it reads the sitemap and prints the payload without
// contacting IndexNow. Pass --submit to POST it. The GitHub workflow
// .github/workflows/indexnow.yml passes --submit only after a successful
// Vercel Production deployment, so previews and CI never submit.
//
// Usage:
//   node scripts/indexnow.mjs                      # dry run against the live sitemap
//   node scripts/indexnow.mjs --sitemap ./sitemap.xml   # dry run against a local file
//   node scripts/indexnow.mjs --submit             # production submission
import { readFile } from "node:fs/promises";

const SITE_URL = "https://www.rezume.so";
const KEY = "6a642bbbe1c480cc6defc7bb39560c6a";
const KEY_LOCATION = `${SITE_URL}/${KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS = 10000;

const args = process.argv.slice(2);
const submit = args.includes("--submit");
const sitemapArg = args.indexOf("--sitemap");
const sitemapSource =
  sitemapArg === -1 ? `${SITE_URL}/sitemap.xml` : args[sitemapArg + 1];

function fail(message) {
  console.error(`[indexnow] ${message}`);
  process.exit(1);
}

async function readSource(source) {
  if (!/^https?:\/\//.test(source)) return readFile(source, "utf8");
  const res = await fetch(source);
  if (!res.ok) fail(`GET ${source} returned ${res.status}`);
  return res.text();
}

const localKey = (await readFile(new URL(`../public/${KEY}.txt`, import.meta.url), "utf8")).trim();
if (localKey !== KEY) fail(`public/${KEY}.txt does not contain the key`);

const xml = await readSource(sitemapSource);
const host = new URL(SITE_URL).host;
const urlList = [...new Set([...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]))]
  .filter((url) => new URL(url).host === host)
  .slice(0, MAX_URLS);
if (urlList.length === 0) fail(`no ${host} URLs found in ${sitemapSource}`);

const payload = { host, key: KEY, keyLocation: KEY_LOCATION, urlList };

if (!submit) {
  console.log(`[indexnow] Dry run: would POST ${urlList.length} URLs from ${sitemapSource} to ${ENDPOINT}`);
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

const keyRes = await fetch(KEY_LOCATION);
const liveKey = keyRes.ok ? (await keyRes.text()).trim() : "";
if (liveKey !== KEY) fail(`${KEY_LOCATION} is not serving the key (status ${keyRes.status})`);

const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
});
const body = await res.text();
if (res.status !== 200 && res.status !== 202) {
  fail(`IndexNow returned ${res.status}: ${body}`);
}
console.log(`[indexnow] Submitted ${urlList.length} URLs (status ${res.status})`);
