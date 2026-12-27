/**
 * `?ref` values for signup CTAs on content pages. The proxy records the ref in
 * the first-touch `rz_attr` cookie and the slug claim persists it to
 * `User.signupRef`, so every guide and tool CTA should link through here.
 * Render these links with `prefetch={false}`: a prefetch would record the ref
 * on view, and the click would then be served from cache without reaching the
 * proxy.
 */

export function guideRef(slug: string): string {
  return `guide-${slug}`;
}

export function toolRef(name: string): string {
  return `tool-${name}`;
}

/** Append `ref` to an internal href, keeping its existing query and hash. */
export function withRef(href: string, ref: string): string {
  const url = new URL(href, "https://rezume.so");
  url.searchParams.set("ref", ref);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function signupHref(ref: string): string {
  return withRef("/signup", ref);
}
