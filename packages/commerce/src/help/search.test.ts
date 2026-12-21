import { describe, expect, it } from "vitest";
import { highlightParts, searchHelp, type HelpEntry } from "./search";

const entry = (questionId: string, question: string, answer: string, topicId = "t"): HelpEntry => ({
  topicId,
  questionId,
  question,
  answer,
});

const ENTRIES = [
  entry("terms", "What are net terms?", "Pay on account with Net 30 or Net 60 terms."),
  entry(
    "invoices",
    "Where are my invoices?",
    "See <invoices>Invoices</invoices> for net amounts and due dates."
  ),
  entry("pickup", "How does pick-up work?", "Choose <branches>a branch</branches> at checkout."),
  entry("cafe", "Café opening hours", "Open daily."),
];

describe("searchHelp", () => {
  it("returns nothing for an empty query", () => {
    expect(searchHelp(ENTRIES, "   ")).toEqual([]);
  });

  it("matches every term across question and answer, ignoring case and accents", () => {
    expect(searchHelp(ENTRIES, "NET").map((item) => item.questionId)).toEqual([
      "terms",
      "invoices",
    ]);
    expect(searchHelp(ENTRIES, "net due").map((item) => item.questionId)).toEqual(["invoices"]);
    expect(searchHelp(ENTRIES, "cafe").map((item) => item.questionId)).toEqual(["cafe"]);
  });

  it("ranks question matches above answer-only matches and keeps the original order for ties", () => {
    const results = searchHelp(ENTRIES, "invoices");
    expect(results.map((item) => item.questionId)).toEqual(["invoices"]);
    expect(searchHelp([ENTRIES[1]!, ENTRIES[0]!], "net").map((item) => item.questionId)).toEqual([
      "terms",
      "invoices",
    ]);
  });

  it("does not match link tag names, only their visible text", () => {
    expect(searchHelp(ENTRIES, "branches")).toEqual([]);
    expect(searchHelp(ENTRIES, "branch").map((item) => item.questionId)).toEqual(["pickup"]);
  });
});

describe("highlightParts", () => {
  it("marks every case-insensitive occurrence of the terms", () => {
    expect(highlightParts("Net 30 or net 60", ["net"])).toEqual([
      { text: "Net", match: true },
      { text: " 30 or ", match: false },
      { text: "net", match: true },
      { text: " 60", match: false },
    ]);
  });

  it("escapes special characters and returns the whole text without terms", () => {
    expect(highlightParts("Price (USD)", ["(usd)"])).toEqual([
      { text: "Price ", match: false },
      { text: "(USD)", match: true },
    ]);
    expect(highlightParts("Plain", [])).toEqual([{ text: "Plain", match: false }]);
  });
});
