import { Building2, ClipboardCheck, Receipt, TrendingDown } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { BRANCHES } from "@nb/commerce/location";

/** Why buy here: volume pricing, net terms, approvals and branches. */
export function BenefitsStrip({ maxDiscount }: { maxDiscount: number }) {
  const { t, formatPercent } = useI18n();
  const items = [
    {
      icon: TrendingDown,
      title: t("home.benefits.volumeTitle"),
      body: t("home.benefits.volumeBody", { percent: formatPercent(maxDiscount / 100) }),
    },
    { icon: Receipt, title: t("home.benefits.termsTitle"), body: t("home.benefits.termsBody") },
    {
      icon: ClipboardCheck,
      title: t("home.benefits.approvalsTitle"),
      body: t("home.benefits.approvalsBody"),
    },
    {
      icon: Building2,
      title: t("home.benefits.branchesTitle", { count: BRANCHES.length }),
      body: t("home.benefits.branchesBody"),
    },
  ];
  return (
    <section
      aria-labelledby="home-benefits"
      className="rounded-3xl border border-border bg-linear-to-br from-surface-2 to-surface p-6 sm:p-8"
    >
      <h2 id="home-benefits" className="sr-only">
        {t("home.benefits.title")}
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
