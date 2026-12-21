import { describe, expect, it } from "vitest";
import { questionKey, stripTags, topicKey } from "@nb/commerce/help";
import en from "@/locales/en";
import { HELP_LINKS, HELP_TOPICS } from "./topics";
describe("help content", () => {
  const dictionary = en as Record<string, unknown>;

  it("has English text for every topic and question", () => {
    for (const topic of HELP_TOPICS) {
      expect(dictionary[topicKey(topic.id, "title")], topic.id).toBeTypeOf("string");
      expect(dictionary[topicKey(topic.id, "description")], topic.id).toBeTypeOf("string");
      for (const question of topic.questions) {
        expect(
          dictionary[questionKey(topic.id, question, "q")],
          `${topic.id}.${question}`
        ).toBeTypeOf("string");
        expect(
          dictionary[questionKey(topic.id, question, "a")],
          `${topic.id}.${question}`
        ).toBeTypeOf("string");
      }
    }
  });

  it("only uses link tags that have a destination", () => {
    for (const topic of HELP_TOPICS) {
      for (const question of topic.questions) {
        const answer = String(dictionary[questionKey(topic.id, question, "a")]);
        for (const [, tag] of answer.matchAll(/<(\w+)>/g))
          expect(HELP_LINKS, `${topic.id}.${question}`).toHaveProperty(tag!);
        expect(stripTags(answer)).not.toMatch(/[<>]/);
      }
    }
  });

  it("includes the topics linked from the footer", () => {
    const ids = HELP_TOPICS.map((topic) => topic.id as string);
    expect(ids).toContain("shipping");
    expect(ids).toContain("payments");
  });
});
