import { useMemo } from "react";
import { Link } from "react-router";
import { ArrowRight, Newspaper, Sparkles } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { Breadcrumbs, Button, Chip, EmptyState, PageContainer } from "@nb/ui";
import {
  JOURNAL_CATEGORIES,
  JOURNAL_POSTS,
  JOURNAL_TAGS,
  featuredPost,
  filterPosts,
  journalFacets,
  postKey,
  useJournalValues,
} from "@/entities/content";
import { PostCard } from "./ui/PostCard";

const schema = {
  category: param.enum(["", ...JOURNAL_CATEGORIES], ""),
  tag: param.enum(["", ...JOURNAL_TAGS], ""),
};

/** The journal: featured story, category and tag filters (in the URL) and the lookbook. */
export default function BlogPage() {
  const { t } = useI18n();
  const values = useJournalValues();
  const [{ category, tag }, setQuery, reset] = useUrlState(schema);
  const facets = journalFacets();
  const posts = useMemo(() => filterPosts(JOURNAL_POSTS, { category, tag }), [category, tag]);
  const filtering = Boolean(category || tag);
  const featured = filtering ? null : featuredPost(JOURNAL_POSTS);
  const rest = posts.filter((post) => post.slug !== featured?.slug);

  const origin = SITE_URL || window.location.origin;
  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "Blog",
      name: t("blog.title"),
      url: `${origin}/blog`,
      blogPost: JOURNAL_POSTS.map((post) => ({
        "@type": "BlogPosting",
        headline: t(postKey(post.slug, "title"), values),
        datePublished: post.publishedAt,
        url: `${origin}/blog/${post.slug}`,
      })),
    }),
    [t, values, origin]
  );
  usePageMeta({
    title: t("blog.title"),
    description: t("blog.metaDescription"),
    canonicalPath: "/blog",
    jsonLd,
  });

  const pill = (active: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
      active
        ? "border-primary bg-primary text-primary-fg"
        : "border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg"
    );

  return (
    <PageContainer>
      <Breadcrumbs
        className="mb-4"
        items={[{ label: t("common.home"), to: "/" }, { label: t("blog.title") }]}
      />
      <header className="mb-8 max-w-3xl animate-fade-up">
        <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-primary uppercase">
          <Newspaper className="size-4" aria-hidden="true" />
          {t("blog.hero.eyebrow")}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
          {t("blog.hero.title")}
        </h1>
        <p className="mt-3 text-fg-muted sm:text-lg">{t("blog.hero.body")}</p>
      </header>

      <div className="mb-6 flex flex-col gap-3">
        <div
          role="group"
          aria-label={t("blog.filter.label")}
          className="-mx-4 scrollbar-none flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          <button
            type="button"
            aria-pressed={!category}
            className={pill(!category)}
            onClick={() => setQuery({ category: "" })}
          >
            {t("blog.filter.all")}
          </button>
          {facets.categories.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={category === id}
              className={pill(category === id)}
              onClick={() => setQuery({ category: category === id ? "" : id })}
            >
              {t(`blog.category.${id}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {tag && (
            <Chip
              onRemove={() => setQuery({ tag: "" })}
              removeLabel={t("blog.filter.removeTag", { tag: t(`blog.tag.${tag}`) })}
            >
              {t("blog.filter.tag", { tag: t(`blog.tag.${tag}`) })}
            </Chip>
          )}
          <p className="text-sm text-fg-muted" aria-live="polite">
            {t("blog.results", { count: posts.length })}
          </p>
        </div>
      </div>

      {featured && (
        <div className="mb-8">
          <PostCard post={featured} featured priority />
        </div>
      )}

      {posts.length ? (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((post) => (
            <li key={post.slug} className="flex">
              <PostCard post={post} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<Newspaper />}
          title={t("blog.empty.title")}
          description={t("blog.empty.body")}
          action={
            <Button variant="secondary" onClick={() => reset()}>
              {t("blog.empty.action")}
            </Button>
          }
        />
      )}

      <section
        aria-labelledby="lookbook-cta"
        className="mt-12 flex flex-col items-start gap-4 rounded-3xl border border-border bg-linear-to-br from-accent-soft via-surface to-primary-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
      >
        <div className="flex items-start gap-4">
          <span
            className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-accent-soft-fg shadow-card"
            aria-hidden="true"
          >
            <Sparkles className="size-6" />
          </span>
          <div>
            <h2 id="lookbook-cta" className="text-xl font-semibold tracking-tight text-fg">
              {t("blog.lookbookCta.title")}
            </h2>
            <p className="mt-1 text-sm text-fg-muted">{t("blog.lookbookCta.body")}</p>
          </div>
        </div>
        <Link
          to="/lookbook"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-fg shadow-xs transition-colors hover:bg-primary-hover"
        >
          {t("blog.lookbookCta.link")}
          <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
        </Link>
      </section>
    </PageContainer>
  );
}
