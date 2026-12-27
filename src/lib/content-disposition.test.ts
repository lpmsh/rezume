import { describe, expect, test } from "bun:test";
import { inlinePdfDisposition } from "./content-disposition";

describe("inlinePdfDisposition", () => {
  test("keeps a plain name", () => {
    expect(inlinePdfDisposition("Jane Doe Resume")).toBe(
      "inline; filename=\"Jane Doe Resume.pdf\"; filename*=UTF-8''Jane%20Doe%20Resume.pdf"
    );
  });

  test("handles decomposed accents", () => {
    expect(inlinePdfDisposition("Jose\u0301")).toBe(
      "inline; filename=\"Jose.pdf\"; filename*=UTF-8''Jos%C3%A9.pdf"
    );
  });

  test.each(["Jose\u0301", "履歴書", "Résumé – 2026 🚀", 'a"b\\c', "a\r\nX-Evil: 1", "100% (it's) *"])(
    "is a valid header value for %j",
    (name) => {
      const value = inlinePdfDisposition(name);
      expect(value).toMatch(/^[\x20-\x7e]+$/);
      expect(value).toMatch(/^inline; filename="[^"\\]*"; filename\*=UTF-8''[^\s"'()*]+$/);
      expect(decodeURIComponent(value.split("UTF-8''")[1])).toBe(
        `${name}.pdf`.normalize("NFC")
      );
    }
  );
});
