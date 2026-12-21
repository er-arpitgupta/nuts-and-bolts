import { Link } from "react-router";
import { BookOpen, Camera, Gift, Lock, RotateCcw, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { SectionHeader } from "@nb/ui";

/** Top brands as links to the catalogue filtered by brand. */
export function BrandStrip({ brands }: { brands: Array<{ brand: string; count: number }> }) {
  const { t } = useI18n();
  if (!brands.length) return null;
  return (
    <section aria-labelledby="home-brands">
      <SectionHeader
        id="home-brands"
        title={t("home.brands.title")}
        description={t("home.brands.description")}
      />
      <ul className="flex flex-wrap gap-2.5">
        {brands.map(({ brand, count }) => (
          <li key={brand}>
            <Link
              to={`/products?brand=${encodeURIComponent(brand)}`}
              className="flex h-12 items-center gap-2 rounded-2xl border border-border bg-surface px-4 text-sm font-semibold tracking-tight text-fg shadow-xs transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
            >
              {brand}
              <span className="text-xs font-normal text-fg-subtle tabular-nums">
                {t("home.brands.count", { count })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Why shop here: free delivery threshold, free returns, secure checkout and rewards. */
export function TrustStrip({ freeShippingFrom }: { freeShippingFrom: string | null }) {
  const { t } = useI18n();
  const items = [
    {
      icon: Truck,
      title: t("home.trust.deliveryTitle"),
      body: freeShippingFrom
        ? t("home.trust.deliveryBody", { amount: freeShippingFrom })
        : t("home.trust.deliveryFast"),
    },
    { icon: RotateCcw, title: t("home.trust.returnsTitle"), body: t("home.trust.returnsBody") },
    { icon: Lock, title: t("home.trust.secureTitle"), body: t("home.trust.secureBody") },
    { icon: Gift, title: t("home.trust.rewardsTitle"), body: t("home.trust.rewardsBody") },
  ];
  return (
    <section
      aria-labelledby="home-trust"
      className="rounded-3xl border border-border bg-linear-to-br from-surface-2 to-surface p-6 sm:p-8"
    >
      <h2 id="home-trust" className="sr-only">
        {t("home.trust.title")}
      </h2>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {items.map((item) => (
          <li key={item.title} className="flex gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-primary shadow-card ring-1 ring-border [&_svg]:size-5">
              <item.icon aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="font-semibold text-fg">{item.title}</h3>
              <p className="mt-1 text-sm text-fg-muted">{item.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Teasers for the journal (blog) and the lookbook. */
export function EditorialTeaser() {
  const { t } = useI18n();
  const cards = [
    {
      to: "/blog",
      icon: BookOpen,
      eyebrow: t("home.editorial.blogEyebrow"),
      title: t("home.editorial.blogTitle"),
      cta: t("home.editorial.blogCta"),
      tone: "from-accent-soft to-surface",
    },
    {
      to: "/lookbook",
      icon: Camera,
      eyebrow: t("home.editorial.lookbookEyebrow"),
      title: t("home.editorial.lookbookTitle"),
      cta: t("home.editorial.lookbookCta"),
      tone: "from-primary-soft to-surface",
    },
  ];
  return (
    <section aria-labelledby="home-editorial">
      <SectionHeader
        id="home-editorial"
        title={t("home.editorial.title")}
        description={t("home.editorial.description")}
      />
      <ul className="grid gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <li key={card.to}>
            <Link
              to={card.to}
              className={`group flex h-full flex-col gap-3 rounded-3xl border border-border bg-linear-to-br ${card.tone} p-6 shadow-card transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-raised sm:p-8`}
            >
              <span className="grid size-11 place-items-center rounded-xl bg-surface text-primary shadow-card ring-1 ring-border">
                <card.icon className="size-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold tracking-wide text-primary uppercase">
                {card.eyebrow}
              </span>
              <span className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                {card.title}
              </span>
              <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-medium text-primary group-hover:underline">
                {card.cta}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
