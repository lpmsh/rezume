/**
 * Build an inline Content-Disposition value for a resume PDF.
 *
 * HTTP header values can't carry arbitrary Unicode: a display name with a
 * combining accent, CJK or an emoji makes both `Response` and the S3 client
 * throw. Send an ASCII fallback plus the exact name in RFC 5987 form.
 */
export function inlinePdfDisposition(displayName: string): string {
  const filename = `${displayName}.pdf`.normalize("NFC");
  const fallback = filename
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\x20-\x7e]|["\\%]/gu, "_");
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `inline; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
