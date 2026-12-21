import type { MessageKey } from "@nb/platform/i18n";

/**
 * Journal (blog) posts. Editorial metadata lives here; the text is in the `blog.*` strings:
 * `blog.post.<slug>.title|excerpt|p1…pN`, author roles in `blog.author.<id>.role`, categories in
 * `blog.category.<id>` and tags in `blog.tag.<id>`. Paragraphs may link to products and pages
 * with the tags of JOURNAL_LINKS.
 */

export const JOURNAL_CATEGORIES = ["style", "tech", "beauty", "home", "gifting"] as const;
type JournalCategory = (typeof JOURNAL_CATEGORIES)[number];

export const JOURNAL_TAGS = [
  "buying-guide",
  "audio",
  "wardrobe",
  "sustainability",
  "skincare",
  "routines",
  "interiors",
  "small-spaces",
  "gift-ideas",
  "budget",
  "watches",
] as const;
type JournalTag = (typeof JOURNAL_TAGS)[number];

/** Author names are not translated; their role is `blog.author.<id>.role`. */
export const JOURNAL_AUTHORS = {
  maya: "Maya Chen",
  daniel: "Daniel Ortiz",
  priya: "Priya Nair",
  lena: "Lena Fischer",
} as const;
type JournalAuthorId = keyof typeof JOURNAL_AUTHORS;

export interface JournalPost {
  slug: string;
  category: JournalCategory;
  tags: readonly JournalTag[];
  author: JournalAuthorId;
  /** Publication day, YYYY-MM-DD. */
  publishedAt: string;
  /** Estimated reading time in minutes. */
  minutes: number;
  /** Number of body paragraphs (`p1` … `pN`). */
  paragraphs: number;
  /** Product whose photo is the post's hero image. */
  heroProductId: number;
  /** Products the post mentions ("Shop the story"). */
  productIds: readonly number[];
  /** Pinned at the top of the journal. */
  featured?: boolean;
}

export const JOURNAL_POSTS: readonly JournalPost[] = [
  {
    slug: "gifts-under-50",
    category: "gifting",
    tags: ["gift-ideas", "budget"],
    author: "maya",
    publishedAt: "2026-12-12",
    minutes: 4,
    paragraphs: 5,
    heroProductId: 6,
    productIds: [6, 107, 182, 157, 46, 110],
    featured: true,
  },
  {
    slug: "how-to-choose-a-watch",
    category: "style",
    tags: ["watches", "buying-guide"],
    author: "daniel",
    publishedAt: "2026-12-05",
    minutes: 5,
    paragraphs: 4,
    heroProductId: 94,
    productIds: [93, 194, 106, 94],
  },
  {
    slug: "small-living-room-makeover",
    category: "home",
    tags: ["interiors", "small-spaces"],
    author: "lena",
    publishedAt: "2026-11-28",
    minutes: 6,
    paragraphs: 5,
    heroProductId: 12,
    productIds: [12, 13, 47, 46, 45, 44],
  },
  {
    slug: "five-minute-morning-skincare",
    category: "beauty",
    tags: ["skincare", "routines"],
    author: "priya",
    publishedAt: "2026-11-20",
    minutes: 3,
    paragraphs: 4,
    heroProductId: 119,
    productIds: [119, 120, 118, 1, 4],
  },
  {
    slug: "capsule-wardrobe-essentials",
    category: "style",
    tags: ["wardrobe", "sustainability"],
    author: "maya",
    publishedAt: "2026-11-12",
    minutes: 5,
    paragraphs: 5,
    heroProductId: 164,
    productIds: [85, 87, 164, 90, 186, 172],
  },
  {
    slug: "wireless-earbuds-buying-guide",
    category: "tech",
    tags: ["audio", "buying-guide"],
    author: "daniel",
    publishedAt: "2026-11-02",
    minutes: 6,
    paragraphs: 5,
    heroProductId: 101,
    productIds: [100, 107, 101, 104, 108],
  },
];

/** Pages journal paragraphs may link to as `<tag>text</tag>`. */
export const JOURNAL_LINKS = {
  giftCards: "/gift-cards",
  deals: "/deals",
  watches: "/category/mens-watches",
  furniture: "/category/furniture",
  skincare: "/category/skin-care",
  audio: "/category/mobile-accessories",
  lookbook: "/lookbook",
  stores: "/stores",
  returns: "/policies/returns",
} as const satisfies Record<string, string>;

type PostPart = "title" | "excerpt" | `p${number}`;

export const postKey = (slug: string, part: PostPart) => `blog.post.${slug}.${part}` as MessageKey;

/** `p1` … `pN` keys of a post's body. */
export const paragraphKeys = (post: Pick<JournalPost, "slug" | "paragraphs">) =>
  Array.from({ length: post.paragraphs }, (_, index) => postKey(post.slug, `p${index + 1}`));

export const findPost = (slug: string | undefined, posts: readonly JournalPost[] = JOURNAL_POSTS) =>
  posts.find((post) => post.slug === slug) ?? null;

/** Newest first. */
export const sortPosts = (posts: readonly JournalPost[]) =>
  [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

export function filterPosts(
  posts: readonly JournalPost[],
  { category = "", tag = "" }: { category?: string; tag?: string }
): JournalPost[] {
  return sortPosts(posts).filter(
    (post) =>
      (!category || post.category === category) &&
      (!tag || (post.tags as readonly string[]).includes(tag))
  );
}

/** The pinned post, or the newest one. */
export const featuredPost = (posts: readonly JournalPost[]) =>
  posts.find((post) => post.featured) ?? sortPosts(posts)[0] ?? null;

/**
 * Posts to read next: same category first, then shared tags; ties go to the newest. Never the
 * post itself.
 */
export function relatedPosts(
  post: JournalPost,
  posts: readonly JournalPost[] = JOURNAL_POSTS,
  limit = 3
): JournalPost[] {
  const score = (candidate: JournalPost) =>
    (candidate.category === post.category ? 2 : 0) +
    candidate.tags.filter((tag) => post.tags.includes(tag)).length;
  return sortPosts(posts)
    .filter((candidate) => candidate.slug !== post.slug)
    .map((candidate, index) => ({ candidate, index, score: score(candidate) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

/** Categories and tags that at least one post uses, in their declared order. */
export function journalFacets(posts: readonly JournalPost[] = JOURNAL_POSTS) {
  return {
    categories: JOURNAL_CATEGORIES.filter((category) =>
      posts.some((post) => post.category === category)
    ),
    tags: JOURNAL_TAGS.filter((tag) => posts.some((post) => post.tags.includes(tag))),
  };
}

/** Every product a post or look features (to preload once). */
export const featuredProductIds = (posts: readonly Pick<JournalPost, "productIds">[]) => [
  ...new Set(posts.flatMap((post) => post.productIds)),
];
