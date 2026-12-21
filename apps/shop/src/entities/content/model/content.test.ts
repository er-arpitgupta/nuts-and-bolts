import { describe, expect, it } from "vitest";
import { questionKey, stripTags, topicKey } from "@nb/commerce/help";
import type { TranslationValues } from "@nb/platform/i18n";
import en from "@/locales/en";
import {
  SHOP_HELP,
  SHOP_HELP_LINKS,
  SHOP_HELP_TOPICS,
  buildHelpEntries,
  type HelpValues,
} from "./help";
import {
  JOURNAL_AUTHORS,
  JOURNAL_LINKS,
  JOURNAL_POSTS,
  featuredPost,
  featuredProductIds,
  filterPosts,
  findPost,
  journalFacets,
  paragraphKeys,
  postKey,
  relatedPosts,
  sortPosts,
} from "./journal";
import { LOOKS, findLook, lookKey } from "./lookbook";
import {
  POLICIES,
  POLICY_IDS,
  POLICY_LINKS,
  isPolicyId,
  policyMessageKeys,
  sectionAnchor,
} from "./policies";

const dictionary = en as Record<string, unknown>;
const text = (key: string) => dictionary[key];

/** Every `<tag>` in a message has a destination, and nothing else looks like markup. */
function expectLinkTags(key: string, links: Record<string, string>) {
  const message = String(text(key));
  for (const [, tag] of message.matchAll(/<(\w+)>/g)) expect(links, key).toHaveProperty(tag!);
  expect(stripTags(message), key).not.toMatch(/[<>]/);
}

describe("help centre content", () => {
  it("has English text for every topic and question", () => {
    expect(SHOP_HELP_TOPICS.length).toBeGreaterThanOrEqual(9);
    for (const topic of SHOP_HELP_TOPICS) {
      expect(text(topicKey(topic.id, "title")), topic.id).toBeTypeOf("string");
      expect(text(topicKey(topic.id, "description")), topic.id).toBeTypeOf("string");
      expect(topic.questions.length, topic.id).toBeGreaterThanOrEqual(3);
      expect(topic.questions.length, topic.id).toBeLessThanOrEqual(5);
      for (const question of topic.questions) {
        expect(text(questionKey(topic.id, question, "q")), `${topic.id}.${question}`).toBeTypeOf(
          "string"
        );
        expect(text(questionKey(topic.id, question, "a")), `${topic.id}.${question}`).toBeTypeOf(
          "string"
        );
      }
    }
  });

  it("only uses link tags that have a destination, and popular topics that exist", () => {
    for (const topic of SHOP_HELP_TOPICS)
      for (const question of topic.questions)
        expectLinkTags(questionKey(topic.id, question, "a"), SHOP_HELP_LINKS);
    const ids = SHOP_HELP_TOPICS.map((topic) => topic.id as string);
    expect(SHOP_HELP.popular.every((id) => ids.includes(id))).toBe(true);
  });

  it("builds the searchable entries the chat assistant uses", () => {
    const values: HelpValues = { threshold: "$75.00", days: 30, years: 5 };
    const translate = (key: string, vars?: TranslationValues) =>
      String(text(key)).replace(/\{(\w+)\}/g, (_, name: string) =>
        String(vars?.[name] ?? `{${name}}`)
      );
    const entries = buildHelpEntries(translate, values);
    expect(entries).toHaveLength(
      SHOP_HELP_TOPICS.reduce((sum, topic) => sum + topic.questions.length, 0)
    );
    const free = entries.find(
      (entry) => entry.topicId === "delivery" && entry.questionId === "free"
    );
    expect(free?.answer).toContain("$75.00");
    expect(entries.some((entry) => /\{\w+\}/.test(entry.answer))).toBe(false);
  });
});

describe("journal", () => {
  it("has text for every post, author, category and tag", () => {
    expect(JOURNAL_POSTS).toHaveLength(6);
    for (const post of JOURNAL_POSTS) {
      expect(text(postKey(post.slug, "title")), post.slug).toBeTypeOf("string");
      expect(text(postKey(post.slug, "excerpt")), post.slug).toBeTypeOf("string");
      expect(post.paragraphs, post.slug).toBeGreaterThanOrEqual(3);
      for (const key of paragraphKeys(post)) {
        expect(text(key), key).toBeTypeOf("string");
        expectLinkTags(key, JOURNAL_LINKS);
      }
      expect(text(`blog.category.${post.category}`)).toBeTypeOf("string");
      expect(text(`blog.author.${post.author}.role`)).toBeTypeOf("string");
      expect(JOURNAL_AUTHORS[post.author]).toBeTruthy();
      for (const tag of post.tags) expect(text(`blog.tag.${tag}`), tag).toBeTypeOf("string");
      expect(post.productIds).toContain(post.heroProductId);
    }
  });

  it("finds, sorts, filters and relates posts", () => {
    expect(findPost("gifts-under-50")?.featured).toBe(true);
    expect(findPost("missing")).toBeNull();
    expect(findPost(undefined)).toBeNull();
    const sorted = sortPosts(JOURNAL_POSTS);
    expect(sorted[0]!.publishedAt >= sorted.at(-1)!.publishedAt).toBe(true);
    expect(
      filterPosts(JOURNAL_POSTS, { category: "style" }).every((post) => post.category === "style")
    ).toBe(true);
    expect(filterPosts(JOURNAL_POSTS, { tag: "buying-guide" }).map((post) => post.slug)).toEqual([
      "how-to-choose-a-watch",
      "wireless-earbuds-buying-guide",
    ]);
    expect(filterPosts(JOURNAL_POSTS, {})).toHaveLength(JOURNAL_POSTS.length);
    expect(featuredPost(JOURNAL_POSTS)?.slug).toBe("gifts-under-50");
    expect(featuredPost(JOURNAL_POSTS.filter((post) => !post.featured))?.slug).toBe(
      "how-to-choose-a-watch"
    );
    expect(featuredPost([])).toBeNull();

    const watch = findPost("how-to-choose-a-watch")!;
    const related = relatedPosts(watch);
    expect(related).toHaveLength(3);
    expect(related.map((post) => post.slug)).not.toContain(watch.slug);
    expect(related[0]!.category).toBe("style");

    const facets = journalFacets();
    expect(facets.categories).toEqual(["style", "tech", "beauty", "home", "gifting"]);
    expect(facets.tags.length).toBeGreaterThan(5);
    expect(featuredProductIds(JOURNAL_POSTS)).toContain(100);
  });
});

describe("lookbook", () => {
  it("has text and an outfit for every look", () => {
    expect(LOOKS.length).toBeGreaterThanOrEqual(3);
    for (const look of LOOKS) {
      for (const part of ["title", "description", "eyebrow"] as const)
        expect(text(lookKey(look.id, part)), `${look.id}.${part}`).toBeTypeOf("string");
      expect(look.productIds).toContain(look.imageProductId);
    }
    expect(findLook("city-weekend")?.productIds.length).toBeGreaterThan(2);
    expect(findLook("nope")).toBeNull();
  });
});

describe("policies", () => {
  it("has text for every section and only links to known pages", () => {
    for (const id of POLICY_IDS) {
      const policy = POLICIES[id];
      expect(policy.sections.length).toBeGreaterThanOrEqual(3);
      expect(policy.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const key of policyMessageKeys(policy)) {
        expect(text(key), key).toBeTypeOf("string");
        expectLinkTags(key, POLICY_LINKS);
      }
    }
  });

  it("recognises policy ids and builds section anchors", () => {
    expect(isPolicyId("returns")).toBe(true);
    expect(isPolicyId("refunds")).toBe(false);
    expect(isPolicyId(undefined)).toBe(false);
    expect(sectionAnchor("returns", "refunds")).toBe("returns-refunds");
  });
});
