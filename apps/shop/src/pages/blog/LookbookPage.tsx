import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Breadcrumbs, PageContainer, Skeleton, buttonVariants } from "@nb/ui";
import { LOOKS, lookKey, type Look } from "@/entities/content";
import {
  ProductImage,
  ProductPrice,
  productPath,
  useCatalog,
  type RetailProduct,
} from "@/entities/product";
import { unitPriceFor, usePromotions } from "@/entities/promotion";
import { QuickAddButton } from "@/features/add-to-cart/QuickAddButton";
import { WishlistButton } from "@/features/wishlist/WishlistButton";
import { EditorialImage } from "./ui/EditorialImage";

function LookItem({ product }: { product: RetailProduct }) {
  return (
    <li className="flex gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card">
      <ProductImage product={product} className="w-20 shrink-0 sm:w-24" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {product.brand && <p className="truncate text-xs text-fg-subtle">{product.brand}</p>}
        <h3 className="text-sm leading-5 font-medium text-fg">
          <Link
            to={productPath(product)}
            className="line-clamp-2 hover:text-primary hover:underline"
          >
            {product.title}
          </Link>
        </h3>
        <ProductPrice product={product} size="sm" />
        <div className="mt-1 flex items-center gap-2">
          <QuickAddButton product={product} className="flex-1 sm:w-44 sm:flex-none" />
          <WishlistButton product={product} size="sm" className="shadow-none" />
        </div>
      </div>
    </li>
  );
}

function LookSection({ look, index, now }: { look: Look; index: number; now: number }) {
  const { t, formatMoney } = useI18n();
  const { byId, isPending } = useCatalog();
  const promotions = usePromotions();
  const products = look.productIds.flatMap((id) => byId.get(id) ?? []);
  const hero = byId.get(look.imageProductId);
  const title = t(lookKey(look.id, "title"));
  const total = products.reduce((sum, product) => sum + unitPriceFor(product, promotions, now), 0);
  const reversed = index % 2 === 1;

  return (
    <section
      id={look.id}
      aria-labelledby={`${look.id}-title`}
      className="grid scroll-mt-32 items-start gap-6 lg:grid-cols-2 lg:gap-10"
    >
      <EditorialImage
        productId={look.imageProductId}
        index={look.imageIndex}
        alt={hero ? t("blog.lookbook.imageAlt", { look: title, product: hero.title }) : title}
        priority={index === 0}
        className={cn(
          "aspect-[4/5] w-full rounded-3xl lg:sticky lg:top-32",
          reversed && "lg:order-2"
        )}
      />
      <div className="flex flex-col gap-4">
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">
          {t(lookKey(look.id, "eyebrow"))}
        </p>
        <h2
          id={`${look.id}-title`}
          className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl"
        >
          {title}
        </h2>
        <p className="text-fg-muted sm:text-lg">{t(lookKey(look.id, "description"))}</p>
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-semibold text-fg">
            {t("blog.lookbook.shopLook")}{" "}
            <span className="text-sm font-normal text-fg-subtle">
              ({t("blog.lookbook.pieces", { count: look.productIds.length })})
            </span>
          </h3>
          {products.length > 0 && (
            <p className="text-sm text-fg-muted tabular-nums">
              {t("blog.lookbook.total", { price: formatMoney(total) })}
            </p>
          )}
        </div>
        {isPending && !products.length ? (
          <ul className="flex flex-col gap-3" aria-hidden="true">
            {look.productIds.map((id) => (
              <li key={id}>
                <Skeleton className="h-24 rounded-2xl" />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col gap-3">
            {products.map((product) => (
              <LookItem key={product.id} product={product} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/** Editorial looks, each with a large photo and its shoppable outfit. */
export default function LookbookPage() {
  const { t } = useI18n();
  const [now] = useState(() => Date.now());
  const origin = SITE_URL || window.location.origin;
  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: t("blog.lookbook.title"),
      description: t("blog.lookbook.metaDescription"),
      url: `${origin}/lookbook`,
      hasPart: LOOKS.map((look) => ({
        "@type": "CreativeWork",
        name: t(lookKey(look.id, "title")),
        url: `${origin}/lookbook#${look.id}`,
      })),
    }),
    [t, origin]
  );
  usePageMeta({
    title: t("blog.lookbook.title"),
    description: t("blog.lookbook.metaDescription"),
    canonicalPath: "/lookbook",
    jsonLd,
  });

  return (
    <PageContainer>
      <Breadcrumbs
        className="mb-4"
        items={[
          { label: t("common.home"), to: "/" },
          { label: t("blog.title"), to: "/blog" },
          { label: t("blog.lookbook.title") },
        ]}
      />
      <header className="mb-10 max-w-3xl animate-fade-up">
        <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-primary uppercase">
          <Sparkles className="size-4" aria-hidden="true" />
          {t("blog.lookbook.eyebrow")}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
          {t("blog.lookbook.title")}
        </h1>
        <p className="mt-3 text-fg-muted sm:text-lg">{t("blog.lookbook.body")}</p>
        <nav aria-label={t("blog.lookbook.title")} className="mt-5">
          <ul className="flex flex-wrap gap-2">
            {LOOKS.map((look) => (
              <li key={look.id}>
                <a
                  href={`#${look.id}`}
                  className="inline-flex rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-fg-muted transition-colors hover:border-primary/40 hover:text-fg"
                >
                  {t(lookKey(look.id, "title"))}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className="flex flex-col gap-16 lg:gap-24">
        {LOOKS.map((look, index) => (
          <LookSection key={look.id} look={look} index={index} now={now} />
        ))}
      </div>

      <div className="mt-16 flex justify-center">
        <Link to="/blog" className={buttonVariants({ variant: "secondary", size: "lg" })}>
          {t("blog.lookbook.journalCta")}
          <ArrowRight className="flip-rtl" aria-hidden="true" />
        </Link>
      </div>
    </PageContainer>
  );
}
