import { describe, expect, it } from "vitest";
import { csvCell, parseCsv, toCsv } from "./csv";
import { createDocumentNumber } from "./id";
import { convertFromUsd, formatMoney, fromCents, sumMoney, toCents } from "./money";
import { clampPage, pageRange, paginate, rangeOf, totalPagesFor } from "./pagination";
import { safeRedirect } from "./redirect";
import { slugify } from "./slug";

describe("csv", () => {
  it("escapes quotes, commas and line breaks", () => {
    expect(toCsv([["a,b", 'say "hi"', "line\nbreak", 3]])).toBe(
      '"a,b","say ""hi""","line\nbreak",3'
    );
  });

  it("neutralises spreadsheet formulas (SEC-09)", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("@sum")).toBe("'@sum");
  });

  it("parses quoted cells, CRLF and spreadsheet pastes", () => {
    expect(parseCsv('sku,qty\r\n"A,1",5\n\nB,"2"\n')).toEqual([
      ["sku", "qty"],
      ["A,1", "5"],
      ["B", "2"],
    ]);
    expect(parseCsv("A\t3\nB\t4")).toEqual([
      ["A", "3"],
      ["B", "4"],
    ]);
    expect(parseCsv("A;3\nB;4")).toEqual([
      ["A", "3"],
      ["B", "4"],
    ]);
    expect(parseCsv('\uFEFF"x ""y"""')).toEqual([['x "y"']]);
  });
});

describe("money", () => {
  it("rounds in cents", () => {
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(fromCents(1999)).toBe(19.99);
    expect(sumMoney([0.1, 0.2])).toBe(0.3);
  });

  it("converts and formats for the locale", () => {
    expect(convertFromUsd(10, "EUR")).toBeCloseTo(9.2);
    expect(formatMoney(1234.5, "USD", "en-US")).toBe("$1,234.50");
    expect(formatMoney(10, "EUR", "de-DE")).toMatch(/^9,20\s€$/);
    expect(formatMoney(1500000, "USD", "en-US", { compact: true })).toBe("$1.5M");
  });
});

describe("pagination", () => {
  it("computes pages and clamps", () => {
    expect(totalPagesFor(0, 10)).toBe(1);
    expect(totalPagesFor(21, 10)).toBe(3);
    expect(clampPage(9, 3)).toBe(3);
    expect(clampPage(Number.NaN, 3)).toBe(1);
    expect(paginate([1, 2, 3, 4, 5], 2, 2)).toEqual([3, 4]);
    expect(rangeOf(2, 10, 25)).toEqual({ from: 11, to: 20, total: 25 });
  });

  it("shows gaps only where pages are skipped", () => {
    expect(pageRange(6, 20)).toEqual([1, "gap", 5, 6, 7, "gap", 20]);
    expect(pageRange(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageRange(1, 1)).toEqual([1]);
  });
});

describe("safeRedirect (SEC-08)", () => {
  it.each([
    ["/account/orders?x=1#top", "/account/orders?x=1#top"],
    ["//evil.com", "/"],
    ["https://evil.com", "/"],
    ["/\\evil.com", "/"],
    ["javascript:alert(1)", "/"],
    ["/ok\u0000", "/"],
    [null, "/"],
  ])("%s → %s", (input, expected) => {
    expect(safeRedirect(input)).toBe(expected);
  });
});

describe("misc", () => {
  it("slugifies accents and punctuation", () => {
    expect(slugify("Men's Shirts & Ties — Été")).toBe("mens-shirts-ties-ete");
  });

  it("creates unique document numbers", () => {
    const now = new Date(2026, 11, 16);
    let calls = 0;
    const repeating = () => (calls++ < 2 ? 0.1234 : 0.5678);
    const first = createDocumentNumber("ORD", [], now, repeating);
    expect(first).toBe("ORD-261216-1234");
    expect(createDocumentNumber("ORD", [first], now, repeating)).toBe("ORD-261216-5678");
  });
});
