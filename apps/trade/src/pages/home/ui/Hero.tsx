import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight, BadgeCheck, FileText, Sparkles, TrendingDown, Truck, Zap } from "lucide-react";
import heroImage from "@/assets/hero-3.webp";
import { cn } from "@nb/platform/lib/cn";
import { Trans, useI18n } from "@nb/platform/i18n";
import { Badge, Skeleton, buttonVariants } from "@nb/ui";
import { BRANCHES } from "@nb/commerce/location";
import { useCurrentUser } from "@/entities/user";
import "./hero.css";

function FloatingCard({
  icon,
  title,
  body,
  tone,
  className,
  delay,
}: {
  icon: ReactNode;
  title: ReactNode;
  body: ReactNode;
  tone: "success" | "primary" | "accent";
  className: string;
  delay: string;
}) {
  return (
    <div
      className={cn(
        "absolute hidden w-56 animate-[hero-float_7s_ease-in-out_infinite] items-center gap-3 rounded-2xl border border-border bg-surface/90 p-3 shadow-pop backdrop-blur-md sm:flex",
        className
      )}
      style={{ animationDelay: delay }}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl [&_svg]:size-5",
          tone === "success" && "bg-success-soft text-success",
          tone === "primary" && "bg-primary-soft text-primary-soft-fg",
          tone === "accent" && "bg-accent-soft text-accent-soft-fg"
        )}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-fg">{title}</span>
        <span className="block truncate text-xs text-fg-muted">{body}</span>
      </span>
    </div>
  );
}

/** Headline, value proposition, calls to action and an illustrated composition with floating cards. */
export function Hero({
  productCount,
  maxDiscount,
  loading,
}: {
  productCount: number;
  maxDiscount: number;
  loading: boolean;
}) {
  const { t, formatNumber, formatPercent } = useI18n();
  const user = useCurrentUser();
  const quotePath = "/account/quotes/new";
  const quoteHref = user ? quotePath : `/login?redirect=${encodeURIComponent(quotePath)}`;
  const percent = formatPercent(maxDiscount / 100);

  const stats = [
    { label: t("home.hero.statProducts"), value: formatNumber(productCount) },
    { label: t("home.hero.statBranches"), value: formatNumber(BRANCHES.length) },
    { label: t("home.hero.statSavings"), value: percent },
  ];

  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface shadow-card"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -start-24 -top-40 size-[30rem] animate-[hero-drift_18s_ease-in-out_infinite] rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -end-28 -bottom-48 size-[32rem] animate-[hero-drift_24s_ease-in-out_infinite_reverse] rounded-full bg-accent/15 blur-3xl" />
        <div className="hero-grid absolute inset-0" />
      </div>

      <div className="grid items-center gap-10 px-5 py-10 sm:px-10 sm:py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12 lg:px-12 lg:py-16 xl:px-14">
        <div className="animate-fade-up">
          <Badge tone="primary" className="mb-5 py-1">
            <Sparkles aria-hidden="true" />
            {t("home.hero.eyebrow")}
          </Badge>
          <h1
            id="home-hero-title"
            className="text-4xl leading-[1.08] font-semibold tracking-tight text-fg sm:text-5xl lg:text-[3.4rem]"
          >
            <Trans
              k="home.hero.title"
              tags={{
                em: (children) => (
                  <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
                    {children}
                  </span>
                ),
              }}
            />
          </h1>
          <p className="mt-5 max-w-xl text-base text-fg-muted sm:text-lg">
            {t("home.hero.body", { percent, branches: BRANCHES.length })}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/products"
              className={buttonVariants({ size: "lg", className: "max-sm:w-full" })}
            >
              {t("nav.shopAll")}
              <ArrowRight className="flip-rtl" aria-hidden="true" />
            </Link>
            <Link
              to="/quick-order"
              className={buttonVariants({
                size: "lg",
                variant: "secondary",
                className: "max-sm:flex-1",
              })}
            >
              <Zap className="text-accent" aria-hidden="true" />
              {t("nav.quickOrder")}
            </Link>
            <Link
              to={quoteHref}
              className={buttonVariants({
                size: "lg",
                variant: "ghost",
                className: "max-sm:flex-1",
              })}
            >
              <FileText aria-hidden="true" />
              {t("product.requestQuote")}
            </Link>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-6">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse gap-0.5">
                <dt className="text-xs text-fg-subtle sm:text-sm">{stat.label}</dt>
                <dd className="text-2xl font-semibold tracking-tight text-fg tabular-nums sm:text-3xl">
                  {loading ? <Skeleton className="h-8 w-16" /> : stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div
          aria-hidden="true"
          className="relative mx-auto w-full max-w-xl animate-scale-in lg:max-w-none"
        >
          <div className="relative aspect-[16/11] overflow-hidden rounded-2xl border border-border bg-surface-2 shadow-raised">
            <img
              src={heroImage}
              alt=""
              width={1024}
              height={512}
              fetchPriority="high"
              className="size-full object-cover object-[30%_center]"
            />
            <div className="absolute inset-0 bg-linear-to-t from-primary/25 via-transparent to-transparent mix-blend-multiply dark:from-bg/60 dark:mix-blend-normal" />
          </div>
          <FloatingCard
            className="-start-6 top-6 lg:-start-10"
            delay="0s"
            tone="success"
            icon={<TrendingDown aria-hidden="true" />}
            title={t("home.hero.cardTierTitle")}
            body={t("home.hero.cardTierBody", { percent })}
          />
          <FloatingCard
            className="-end-4 top-[44%] lg:-end-8"
            delay="-2.5s"
            tone="primary"
            icon={<Truck aria-hidden="true" />}
            title={t("home.hero.cardShippingTitle")}
            body={t("home.hero.cardShippingBody", { count: BRANCHES.length })}
          />
          <FloatingCard
            className="start-8 -bottom-6"
            delay="-5s"
            tone="accent"
            icon={<BadgeCheck aria-hidden="true" />}
            title={t("home.hero.cardApprovalTitle")}
            body={t("home.hero.cardApprovalBody")}
          />
        </div>
      </div>
    </section>
  );
}
