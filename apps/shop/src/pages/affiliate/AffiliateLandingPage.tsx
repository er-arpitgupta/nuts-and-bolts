import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  BadgePercent,
  CalendarClock,
  Check,
  Copy,
  Gift,
  Headphones,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  UserPlus,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Button, EmptyState, PageContainer, buttonVariants, toast } from "@nb/ui";
import { firstName } from "@nb/commerce/account";
import { useCategoryLabel } from "@nb/commerce/product";
import { track } from "@/entities/analytics";
import { rememberAttribution } from "@/entities/attribution";
import { cartActions } from "@/entities/cart";
import { findCustomerByReferral, useCurrentCustomer, useCustomersStore } from "@/entities/customer";
import { useCatalog } from "@/entities/product";
import { inScope, usePromotions, type Promotion } from "@/entities/promotion";
import { absoluteUrl, copyText } from "@/features/share/share";
import { ProductRail } from "@/widgets/product-rail/ProductRail";
import { landingTarget, resolveLanding, usesLeft, type Landing } from "./model/landing";

function useOfferText() {
  const { t, formatMoney } = useI18n();
  return (promotion: Promotion) => {
    switch (promotion.kind) {
      case "amount":
        return t("affiliate.offer.amount", { value: formatMoney(promotion.value) });
      case "free_shipping":
        return t("affiliate.offer.free_shipping");
      case "bogo":
        return t("affiliate.offer.bogo", { value: promotion.value });
      case "gift":
        return t("affiliate.offer.gift");
      default:
        return t("affiliate.offer.percent", { value: promotion.value });
    }
  };
}

function Perks() {
  const { t } = useI18n();
  const perks = [
    { icon: Truck, label: t("shell.trust.delivery") },
    { icon: RotateCcw, label: t("shell.trust.returns") },
    { icon: ShieldCheck, label: t("shell.trust.secure") },
    { icon: Headphones, label: t("shell.trust.support") },
  ];
  return (
    <ul className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {perks.map((perk) => (
        <li
          key={perk.label}
          className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 text-sm font-medium text-fg"
        >
          <span
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg"
            aria-hidden="true"
          >
            <perk.icon className="size-4" />
          </span>
          {perk.label}
        </li>
      ))}
    </ul>
  );
}

function CodeBox({ code }: { code: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-medium tracking-wide text-fg-subtle uppercase">
        {t("affiliate.codeLabel")}
      </p>
      <div className="flex items-center gap-2">
        <span className="flex h-12 min-w-40 items-center justify-center rounded-xl border-2 border-dashed border-primary/50 bg-primary-soft px-5 font-mono text-xl font-bold tracking-widest text-primary-soft-fg">
          {code}
        </span>
        <Button
          variant="secondary"
          size="icon"
          aria-label={t("affiliate.copy")}
          title={t("affiliate.copy")}
          onClick={async () => {
            if (await copyText(code)) {
              setCopied(true);
              toast.success(t("affiliate.copied"));
            }
          }}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </Button>
      </div>
    </div>
  );
}

function AffiliateOffer({ promotion }: { promotion: Promotion }) {
  const { t, formatMoney, formatDate, formatList } = useI18n();
  const navigate = useNavigate();
  const categoryLabel = useCategoryLabel();
  const offerText = useOfferText();
  const { products, isPending } = useCatalog();
  const partner = promotion.affiliate ?? "";
  const code = promotion.code ?? "";
  const offer = offerText(promotion);
  const left = usesLeft(promotion);
  usePageMeta({
    title: t("affiliate.metaTitle", { partner }),
    description: t("affiliate.metaDescription", { code, offer }),
    noIndex: true,
  });
  const featured = useMemo(
    () =>
      products
        .filter((product) => inScope(promotion, product))
        .sort((a, b) => b.popularity - a.popularity)
        .slice(0, 8),
    [products, promotion]
  );

  const conditions: Array<{ icon: ReactNode; text: string }> = [
    {
      icon: <Tag />,
      text: promotion.productIds.length
        ? t("affiliate.scope.products")
        : promotion.categories.length
          ? t("affiliate.scope.categories", {
              categories: formatList(promotion.categories.map(categoryLabel)),
            })
          : t("affiliate.scope.all"),
    },
    ...(promotion.minSubtotal > 0
      ? [
          {
            icon: <ShoppingBag />,
            text: t("affiliate.minimum", { amount: formatMoney(promotion.minSubtotal) }),
          },
        ]
      : []),
    ...(promotion.firstOrderOnly ? [{ icon: <UserPlus />, text: t("affiliate.firstOrder") }] : []),
    ...(promotion.endsAt
      ? [
          {
            icon: <CalendarClock />,
            text: t("affiliate.ends", { date: formatDate(promotion.endsAt, "long") }),
          },
        ]
      : []),
    ...(left !== null && left <= 1000
      ? [{ icon: <BadgePercent />, text: t("affiliate.usesLeft", { count: left }) }]
      : []),
  ];

  const shopNow = () => {
    cartActions.applyCode(code);
    rememberAttribution({ kind: "affiliate", code, partner });
    track("select_promotion", {
      promotion_id: promotion.id,
      promotion_name: promotion.name,
      creative_slot: "affiliate_landing",
      code,
      affiliate: partner,
    });
    toast.success(t("affiliate.applied", { code }), { description: t("affiliate.appliedBody") });
    void navigate(landingTarget(promotion));
  };

  return (
    <PageContainer>
      <section className="relative overflow-hidden rounded-3xl border border-border bg-linear-to-br from-primary-soft via-surface to-accent-soft px-5 py-10 sm:px-10 sm:py-14">
        <div
          className="pointer-events-none absolute -end-20 -top-24 size-72 rounded-full bg-primary/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative grid animate-fade-up gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-center">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold tracking-wide text-primary uppercase">
              <Gift className="size-4" aria-hidden="true" />
              {t("affiliate.eyebrow", { partner })}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
              {t("affiliate.headline", { offer, partner })}
            </h1>
            <p className="mt-4 max-w-2xl text-fg-muted sm:text-lg">
              {t("affiliate.body", { partner, code })}
            </p>
            <ul className="mt-6 flex flex-col gap-2">
              {conditions.map((condition) => (
                <li key={condition.text} className="flex items-center gap-2.5 text-sm text-fg">
                  <span className="text-primary [&_svg]:size-4" aria-hidden="true">
                    {condition.icon}
                  </span>
                  {condition.text}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface/90 p-5 shadow-raised backdrop-blur">
            <CodeBox code={code} />
            <Button size="lg" icon={<ShoppingBag aria-hidden="true" />} onClick={shopNow}>
              {t("affiliate.shopNow")}
            </Button>
            <p className="text-xs text-fg-subtle">{t("affiliate.terms")}</p>
          </div>
        </div>
      </section>
      <Perks />
      <ProductRail
        className="mt-12"
        title={t("affiliate.featured")}
        products={featured}
        loading={isPending && !featured.length}
      />
    </PageContainer>
  );
}

function ReferralInvite({ landing }: { landing: Extract<Landing, { kind: "referral" }> }) {
  const { t } = useI18n();
  const name = firstName(landing.referrer.name);
  usePageMeta({ title: t("affiliate.referral.title", { name }), noIndex: true });
  const link = absoluteUrl(`/r/${landing.code}`);

  if (landing.own)
    return (
      <PageContainer className="max-w-2xl py-16">
        <EmptyState
          titleAs="h1"
          icon={<UserPlus />}
          title={t("affiliate.referral.own.title")}
          description={t("affiliate.referral.own.body")}
          action={
            <>
              <Button
                icon={<Copy aria-hidden="true" />}
                onClick={async () => {
                  if (await copyText(link)) toast.success(t("affiliate.referral.copied"));
                }}
              >
                {t("affiliate.referral.copy")}
              </Button>
              <Link to="/account/loyalty" className={buttonVariants({ variant: "secondary" })}>
                {t("affiliate.referral.rewards")}
              </Link>
            </>
          }
        />
      </PageContainer>
    );

  const remember = () => {
    rememberAttribution({ kind: "referral", code: landing.code, partner: null });
    track("select_promotion", {
      promotion_id: landing.welcome?.id ?? null,
      creative_slot: "referral_landing",
      referral_code: landing.code,
    });
  };

  return (
    <PageContainer>
      <section className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-border bg-linear-to-br from-accent-soft via-surface to-primary-soft px-5 py-12 text-center sm:px-12 sm:py-16">
        <div className="animate-fade-up">
          <span
            className="mx-auto grid size-16 place-items-center rounded-full bg-surface text-primary shadow-card"
            aria-hidden="true"
          >
            <UserPlus className="size-7" />
          </span>
          <p className="mt-5 text-sm font-semibold tracking-wide text-primary uppercase">
            {t("affiliate.referral.eyebrow")}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            {t("affiliate.referral.title", { name })}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-fg-muted sm:text-lg">
            {landing.welcome
              ? t("affiliate.referral.body", {
                  name,
                  percent: landing.welcome.value,
                  code: landing.welcome.code ?? "",
                })
              : t("affiliate.referral.bodyNoOffer", { name })}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to={`/register?ref=${encodeURIComponent(landing.code)}`}
              onClick={remember}
              className={buttonVariants({ size: "lg" })}
            >
              <UserPlus aria-hidden="true" />
              {t("affiliate.referral.cta")}
            </Link>
            <Link
              to="/login"
              onClick={remember}
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              {t("affiliate.referral.signIn")}
            </Link>
          </div>
        </div>
      </section>
      <Perks />
    </PageContainer>
  );
}

function OfferUnavailable({
  landing,
}: {
  landing: Extract<Landing, { kind: "unavailable" | "invalid" }>;
}) {
  const { t, formatDate } = useI18n();
  const code = landing.kind === "invalid" ? landing.code : (landing.promotion.code ?? "");
  const [title, body] =
    landing.kind === "invalid"
      ? [t("affiliate.invalid.title"), t("affiliate.invalid.body", { code })]
      : landing.reason === "notStarted"
        ? [
            t("affiliate.notStarted.title"),
            t("affiliate.notStarted.body", {
              code,
              date: landing.promotion.startsAt
                ? formatDate(landing.promotion.startsAt, "long")
                : "",
            }),
          ]
        : [t(`affiliate.${landing.reason}.title`), t(`affiliate.${landing.reason}.body`, { code })];
  usePageMeta({ title, noIndex: true });
  return (
    <PageContainer className="max-w-2xl py-16">
      <EmptyState
        titleAs="h1"
        icon={<BadgePercent />}
        title={title}
        description={body}
        action={
          <Link to="/deals" className={buttonVariants({})}>
            {t("affiliate.browseDeals")}
          </Link>
        }
      />
    </PageContainer>
  );
}

/** /r/:code: an affiliate partner's offer, a friend's referral invitation or a friendly dead end. */
export default function AffiliateLandingPage() {
  const { code } = useParams();
  const promotions = usePromotions();
  const customers = useCustomersStore((state) => state.customers);
  const viewer = useCurrentCustomer();
  const [now] = useState(() => Date.now());
  const landing = useMemo(
    () =>
      resolveLanding(code, {
        promotions,
        findReferrer: (value) => findCustomerByReferral(customers, value),
        viewerId: viewer?.id ?? null,
        now,
      }),
    [code, promotions, customers, viewer, now]
  );
  switch (landing.kind) {
    case "affiliate":
      return <AffiliateOffer promotion={landing.promotion} />;
    case "referral":
      return <ReferralInvite landing={landing} />;
    default:
      return <OfferUnavailable landing={landing} />;
  }
}
