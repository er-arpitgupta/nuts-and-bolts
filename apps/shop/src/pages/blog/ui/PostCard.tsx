import { Link } from "react-router";
import { ArrowRight, Clock } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge } from "@nb/ui";
import { JOURNAL_AUTHORS, postKey, useJournalValues, type JournalPost } from "@/entities/content";
import { EditorialImage } from "./EditorialImage";

const day = (value: string) => new Date(`${value}T12:00:00`);

/** Byline: author, date and reading time. */
export function PostMeta({ post, className }: { post: JournalPost; className?: string }) {
  const { t, formatDate } = useI18n();
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-subtle",
        className
      )}
    >
      <span>{t("blog.by", { author: JOURNAL_AUTHORS[post.author] })}</span>
      <span aria-hidden="true">·</span>
      <time dateTime={post.publishedAt}>{formatDate(day(post.publishedAt), "medium")}</time>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1">
        <Clock className="size-3.5" aria-hidden="true" />
        {t("blog.minutes", { count: post.minutes })}
      </span>
    </p>
  );
}

/** A story in the journal grid (the whole card opens the post). */
export function PostCard({
  post,
  featured = false,
  priority = false,
  headingLevel = "h2",
}: {
  post: JournalPost;
  featured?: boolean;
  priority?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const { t } = useI18n();
  const values = useJournalValues();
  const Heading = headingLevel;
  const title = t(postKey(post.slug, "title"), values);
  return (
    <article
      className={cn(
        "group relative flex animate-fade-up flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition-[box-shadow,transform,border-color] duration-300 hover:-translate-y-1 hover:border-border-strong hover:shadow-raised",
        featured && "md:grid md:grid-cols-2"
      )}
    >
      <EditorialImage
        productId={post.heroProductId}
        alt=""
        priority={priority}
        className={cn("aspect-[4/3] w-full", featured && "md:aspect-auto md:h-full md:min-h-80")}
      />
      <div className={cn("flex flex-1 flex-col gap-2 p-5", featured && "md:justify-center md:p-8")}>
        <div className="flex flex-wrap items-center gap-2">
          {featured && <Badge tone="accent">{t("blog.featured")}</Badge>}
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            {t(`blog.category.${post.category}`)}
          </span>
        </div>
        <Heading
          className={cn(
            "font-semibold tracking-tight text-fg",
            featured ? "text-2xl sm:text-3xl" : "text-lg"
          )}
        >
          <Link
            to={`/blog/${post.slug}`}
            className="after:absolute after:inset-0 after:content-[''] hover:text-primary focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {title}
          </Link>
        </Heading>
        <p className={cn("text-sm text-fg-muted", !featured && "line-clamp-3")}>
          {t(postKey(post.slug, "excerpt"), values)}
        </p>
        <PostMeta post={post} className="mt-auto pt-2" />
        {featured && (
          <span
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
            aria-hidden="true"
          >
            {t("blog.read")}
            <ArrowRight className="size-4 flip-rtl transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
          </span>
        )}
      </div>
    </article>
  );
}
