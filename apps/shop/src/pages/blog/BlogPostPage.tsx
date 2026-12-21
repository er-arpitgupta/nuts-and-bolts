import { useMemo, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { Link2, Mail, Newspaper, Share2 } from "lucide-react";
import { SITE_URL } from "@nb/platform/config/env";
import { Trans, useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Avatar,
  Breadcrumbs,
  Button,
  EmptyState,
  PageContainer,
  buttonVariants,
  toast,
} from "@nb/ui";
import { initials } from "@nb/commerce/account";
import { track } from "@/entities/analytics";
import {
  JOURNAL_AUTHORS,
  JOURNAL_LINKS,
  findPost,
  paragraphKeys,
  postKey,
  relatedPosts,
  useJournalValues,
  type JournalPost,
} from "@/entities/content";
import { useCatalog } from "@/entities/product";
import { absoluteUrl, canShareNatively, copyText, shareLink } from "@/features/share/share";
import { ProductRail } from "@/widgets/product-rail/ProductRail";
import { EditorialImage } from "./ui/EditorialImage";
import { PostCard, PostMeta } from "./ui/PostCard";

const linkClass = "font-medium text-primary underline underline-offset-2 hover:no-underline";
const tags = Object.fromEntries(
  Object.entries(JOURNAL_LINKS).map(([tag, to]) => [
    tag,
    (children: ReactNode) => (
      <Link to={to} className={linkClass}>
        {children}
      </Link>
    ),
  ])
);

function ShareBar({ post, title, url }: { post: JournalPost; title: string; url: string }) {
  const { t } = useI18n();
  const shared = (method: string) =>
    track("share", { method, content_type: "article", item_id: post.slug });
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const networks = [
    {
      id: "x",
      label: t("blog.post.shareX"),
      href: `https://x.com/intent/post?url=${encoded}&text=${text}`,
    },
    {
      id: "facebook",
      label: t("blog.post.shareFacebook"),
      href: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
    },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canShareNatively() && (
        <Button
          variant="secondary"
          size="sm"
          icon={<Share2 aria-hidden="true" />}
          onClick={async () => {
            const result = await shareLink({ url, title });
            if (result === "shared") shared("native");
            else if (result === "copied") toast.success(t("blog.post.linkCopied"));
          }}
        >
          {t("blog.post.share")}
        </Button>
      )}
      <Button
        variant="secondary"
        size="sm"
        icon={<Link2 aria-hidden="true" />}
        onClick={async () => {
          if (await copyText(url)) {
            shared("copy_link");
            toast.success(t("blog.post.linkCopied"));
          }
        }}
      >
        {t("blog.post.copyLink")}
      </Button>
      {networks.map((network) => (
        <a
          key={network.id}
          href={network.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => shared(network.id)}
          className={buttonVariants({ variant: "secondary", size: "sm" })}
        >
          {network.label}
          <span className="sr-only">{t("blog.post.newTab")}</span>
        </a>
      ))}
      <a
        href={`mailto:?subject=${text}&body=${encoded}`}
        onClick={() => shared("email")}
        className={buttonVariants({ variant: "secondary", size: "sm" })}
      >
        <Mail aria-hidden="true" />
        {t("blog.post.shareEmail")}
      </a>
    </div>
  );
}

function PostNotFound() {
  const { t } = useI18n();
  usePageMeta({ title: t("blog.post.notFound.title"), noIndex: true });
  return (
    <PageContainer className="max-w-2xl py-16">
      <EmptyState
        titleAs="h1"
        icon={<Newspaper />}
        title={t("blog.post.notFound.title")}
        description={t("blog.post.notFound.body")}
        action={
          <Link to="/blog" className={buttonVariants({})}>
            {t("blog.post.back")}
          </Link>
        }
      />
    </PageContainer>
  );
}

function PostView({ post }: { post: JournalPost }) {
  const { t } = useI18n();
  const values = useJournalValues();
  const { byId, isPending } = useCatalog();
  const title = t(postKey(post.slug, "title"), values);
  const excerpt = t(postKey(post.slug, "excerpt"), values);
  const author = JOURNAL_AUTHORS[post.author];
  const origin = SITE_URL || window.location.origin;
  const url = absoluteUrl(`/blog/${post.slug}`, origin);
  const products = post.productIds.flatMap((id) => byId.get(id) ?? []);
  const hero = byId.get(post.heroProductId);
  const related = relatedPosts(post);

  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      description: excerpt,
      ...(hero ? { image: [hero.images[0] ?? hero.thumbnail] } : {}),
      datePublished: post.publishedAt,
      dateModified: post.publishedAt,
      author: { "@type": "Person", name: author },
      publisher: { "@type": "Organization", name: t("brand.name"), url: origin },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      articleSection: t(`blog.category.${post.category}`),
      keywords: post.tags.map((tag) => t(`blog.tag.${tag}`)).join(", "),
    }),
    [title, excerpt, hero, post, author, t, origin, url]
  );
  usePageMeta({
    title,
    description: excerpt,
    canonicalPath: `/blog/${post.slug}`,
    image: hero?.images[0] ?? hero?.thumbnail,
    jsonLd,
  });

  return (
    <PageContainer>
      <Breadcrumbs
        className="mb-6"
        items={[
          { label: t("common.home"), to: "/" },
          { label: t("blog.title"), to: "/blog" },
          { label: title },
        ]}
      />
      <article>
        <header className="mx-auto max-w-3xl animate-fade-up text-center">
          <Link
            to={`/blog?category=${post.category}`}
            className="text-sm font-semibold tracking-wide text-primary uppercase hover:underline"
          >
            {t(`blog.category.${post.category}`)}
          </Link>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 text-lg text-fg-muted">{excerpt}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Avatar
              name={author}
              initials={initials(author)}
              className="bg-primary-soft text-primary-soft-fg"
            />
            <div className="text-start">
              <p className="text-sm font-semibold text-fg">{author}</p>
              <p className="text-xs text-fg-subtle">{t(`blog.author.${post.author}.role`)}</p>
            </div>
          </div>
          <PostMeta post={post} className="mt-3 justify-center" />
        </header>

        <EditorialImage
          productId={post.heroProductId}
          alt={hero?.title ?? ""}
          priority
          className="mx-auto mt-8 aspect-[16/9] max-w-5xl rounded-3xl"
        />

        <div className="mx-auto mt-10 flex max-w-2xl flex-col gap-5 text-lg leading-relaxed text-fg">
          {paragraphKeys(post).map((key) => (
            <p key={key}>
              <Trans k={key} values={values} tags={tags} />
            </p>
          ))}
        </div>

        <footer className="mx-auto mt-10 flex max-w-2xl flex-col gap-5 border-t border-border pt-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="me-1 text-sm font-semibold text-fg">{t("blog.post.tags")}</h2>
            <ul className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    to={`/blog?tag=${tag}`}
                    className="inline-flex rounded-full border border-border bg-surface px-3 py-1 text-sm text-fg-muted transition-colors hover:border-primary/40 hover:text-fg"
                  >
                    #{t(`blog.tag.${tag}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-semibold text-fg">{t("blog.post.shareTitle")}</h2>
            <ShareBar post={post} title={title} url={url} />
          </div>
        </footer>
      </article>

      <ProductRail
        className="mt-14"
        title={t("blog.post.shopTitle")}
        description={t("blog.post.shopDescription")}
        products={products}
        loading={isPending && !products.length}
      />

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-14">
          <h2
            id="related-title"
            className="mb-5 text-xl font-semibold tracking-tight text-fg sm:text-2xl"
          >
            {t("blog.post.related")}
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <li key={item.slug} className="flex">
                <PostCard post={item} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageContainer>
  );
}

/** A journal story with its products, tags, share links, related stories and Article JSON-LD. */
export default function BlogPostPage() {
  const { slug } = useParams();
  const post = findPost(slug);
  if (!post) return <PostNotFound />;
  return <PostView key={post.slug} post={post} />;
}
