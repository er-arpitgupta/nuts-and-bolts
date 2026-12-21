import { useMemo } from "react";
import {
  Check,
  Copy,
  Crown,
  Gift,
  Share2,
  ShoppingBag,
  Star,
  UserPlus,
  Wallet,
} from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { useDataList } from "@nb/platform/hooks/useDataList";
import { cn } from "@nb/platform/lib/cn";
import { firstName } from "@nb/commerce/account";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  PageHeader,
  Pagination,
  Progress,
  Stat,
  toast,
} from "@nb/ui";
import { track } from "@/entities/analytics";
import { pointsToMoney } from "@/entities/cart";
import { useCurrentCustomer, useCustomersStore } from "@/entities/customer";
import {
  LOYALTY_TIERS,
  REFERRAL_BONUS,
  WELCOME_BONUS,
  useLoyalty,
  type LedgerEntry,
  type LoyaltyTier,
} from "@/entities/loyalty";

const BENEFITS: Record<LoyaltyTier, MessageKey[]> = {
  bronze: ["loyalty.benefit.welcome", "loyalty.benefit.birthday"],
  silver: ["loyalty.benefit.birthday", "loyalty.benefit.earlyAccess"],
  gold: ["loyalty.benefit.birthday", "loyalty.benefit.earlyAccess", "loyalty.benefit.support"],
  platinum: [
    "loyalty.benefit.birthday",
    "loyalty.benefit.earlyAccess",
    "loyalty.benefit.support",
    "loyalty.benefit.events",
  ],
};

function EntryText({ entry }: { entry: LedgerEntry }) {
  const { t } = useI18n();
  return (
    <>
      {t(`loyalty.kind.${entry.kind}`, {
        number: entry.orderNumber ?? "",
        name: firstName(entry.note) || entry.note,
      })}
    </>
  );
}

export default function LoyaltyPage() {
  const { t, formatMoney, formatNumber, formatDate } = useI18n();
  usePageMeta({ title: t("loyalty.title"), noIndex: true });
  const customer = useCurrentCustomer()!;
  const loyalty = useLoyalty(customer.id);
  const customers = useCustomersStore((state) => state.customers);
  const friends = useMemo(
    () => customers.filter((candidate) => candidate.referredBy === customer.referralCode),
    [customers, customer.referralCode]
  );
  const rewardedIds = new Set(
    loyalty.entries.filter((entry) => entry.referralId).map((entry) => entry.referralId)
  );
  const inviteUrl = `${window.location.origin}/register?ref=${encodeURIComponent(customer.referralCode)}`;
  const list = useDataList(loyalty.entries, {
    persistKey: "loyalty-history",
    searchText: (entry) => `${entry.kind} ${entry.orderNumber ?? ""} ${entry.note}`,
    sorters: { date: (a, b) => a.at.localeCompare(b.at) },
    defaultSort: { id: "date", dir: "desc" },
  });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success(t("loyalty.referral.copied"));
    } catch {
      toast.error(t("orders.tracking.copyFailed"));
    }
  };
  const share = async () => {
    track("share", { method: "native", content_type: "referral" });
    try {
      await navigator.share({
        title: t("loyalty.referral.shareTitle"),
        text: t("loyalty.referral.shareText"),
        url: inviteUrl,
      });
    } catch {
      /* cancelled */
    }
  };
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <>
      <PageHeader title={t("loyalty.title")} description={t("loyalty.description")} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label={t("loyalty.balance")}
          value={formatNumber(loyalty.balance)}
          hint={t("loyalty.balanceValue", { value: formatMoney(pointsToMoney(loyalty.balance)) })}
          icon={<Wallet />}
        />
        <Stat
          label={t("loyalty.tiers.current")}
          value={t(`loyalty.tier.${loyalty.tier}`)}
          hint={
            loyalty.next
              ? t("loyalty.progress", {
                  points: loyalty.next.remaining,
                  tier: t(`loyalty.tier.${loyalty.next.tier.id}`),
                })
              : t("loyalty.top")
          }
          icon={<Crown />}
          tone="accent"
        />
        <Stat
          label={t("loyalty.lifetime")}
          value={formatNumber(loyalty.lifetime)}
          hint={t("loyalty.lifetimeHint")}
          icon={<Star />}
          tone="info"
        />
      </div>
      {loyalty.next && (
        <Card className="mt-4 p-5">
          <Progress
            value={loyalty.next.percent}
            label={t("loyalty.progressLabel", { tier: t(`loyalty.tier.${loyalty.next.tier.id}`) })}
          />
          <p className="mt-2 text-sm text-fg-muted">
            {t("loyalty.progress", {
              points: loyalty.next.remaining,
              tier: t(`loyalty.tier.${loyalty.next.tier.id}`),
            })}
          </p>
        </Card>
      )}

      <section aria-labelledby="tiers-title" className="mt-8">
        <h2 id="tiers-title" className="mb-3 text-lg font-semibold text-fg">
          {t("loyalty.tiers.title")}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {LOYALTY_TIERS.map((tier) => {
            const current = tier.id === loyalty.tier;
            return (
              <li
                key={tier.id}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "flex flex-col gap-2 rounded-2xl border bg-surface p-4 shadow-card",
                  current ? "border-primary ring-2 ring-primary/20" : "border-border"
                )}
              >
                <p className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-fg">{t(`loyalty.tier.${tier.id}`)}</span>
                  {current && <Badge tone="primary">{t("loyalty.tiers.current")}</Badge>}
                </p>
                <p className="text-xs text-fg-subtle">
                  {t("loyalty.tiers.from", { points: tier.min })}
                </p>
                <ul className="flex flex-col gap-1 text-sm text-fg-muted">
                  <li className="flex items-start gap-1.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    {t("loyalty.benefit.points", { rate: tier.multiplier })}
                  </li>
                  {BENEFITS[tier.id].map((benefit) => (
                    <li key={benefit} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                      {t(benefit, { points: WELCOME_BONUS })}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={t("loyalty.referral.title")}
            description={t("loyalty.referral.body", { points: REFERRAL_BONUS })}
          />
          <CardBody className="flex flex-col gap-4">
            <div>
              <p className="text-xs font-medium tracking-wide text-fg-subtle uppercase">
                {t("loyalty.referral.code")}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-wider text-fg">
                {customer.referralCode}
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="invite-link" className="text-sm font-medium text-fg">
                {t("loyalty.referral.link")}
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="invite-link"
                  readOnly
                  value={inviteUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-surface-2 px-3 font-mono text-xs text-fg"
                />
                <Button
                  variant="secondary"
                  icon={<Copy aria-hidden="true" />}
                  onClick={() => void copy()}
                >
                  {t("loyalty.referral.copy")}
                </Button>
                {canShare && (
                  <Button
                    variant="ghost"
                    icon={<Share2 aria-hidden="true" />}
                    onClick={() => void share()}
                  >
                    {t("loyalty.referral.share")}
                  </Button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <Badge tone="info">{t("loyalty.referral.joined", { count: friends.length })}</Badge>
              <Badge tone="success">
                {t("loyalty.referral.rewarded", { count: rewardedIds.size })}
              </Badge>
            </div>
            {friends.length > 0 && (
              <div>
                <p className="text-sm font-medium text-fg">{t("loyalty.referral.friends")}</p>
                <ul className="mt-2 flex flex-col gap-2">
                  {friends.map((friend) => (
                    <li key={friend.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-2 text-fg">
                        <UserPlus className="size-4 text-fg-subtle" aria-hidden="true" />
                        {firstName(friend.name)}
                      </span>
                      <span
                        className={rewardedIds.has(friend.id) ? "text-success" : "text-fg-muted"}
                      >
                        {rewardedIds.has(friend.id)
                          ? t("loyalty.referral.done")
                          : t("loyalty.referral.pending")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={t("loyalty.earn.title")} />
          <CardBody>
            <ul className="flex flex-col gap-3 text-sm text-fg-muted">
              <li className="flex items-start gap-2">
                <ShoppingBag className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {t("loyalty.earn.shop")}
              </li>
              <li className="flex items-start gap-2">
                <Gift className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {t("loyalty.earn.join", { points: WELCOME_BONUS })}
              </li>
              <li className="flex items-start gap-2">
                <UserPlus className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {t("loyalty.earn.refer", { points: REFERRAL_BONUS })}
              </li>
              <li className="flex items-start gap-2">
                <Wallet className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {t("loyalty.earn.redeem", { value: formatMoney(1) })}
              </li>
            </ul>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-8">
        <CardHeader title={t("loyalty.history.title")} />
        {list.total === 0 ? (
          <p className="p-5 text-sm text-fg-muted">{t("loyalty.history.empty")}</p>
        ) : (
          <>
            <ul className="divide-y divide-border px-5">
              {list.rows.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block text-fg">
                      <EntryText entry={entry} />
                    </span>
                    <time dateTime={entry.at} className="block text-xs text-fg-subtle">
                      {formatDate(entry.at)}
                    </time>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 font-semibold tabular-nums",
                      entry.points >= 0 ? "text-success" : "text-fg-muted"
                    )}
                  >
                    {entry.points > 0 ? "+" : "−"}
                    {t("loyalty.history.points", { points: Math.abs(entry.points) })}
                  </span>
                </li>
              ))}
            </ul>
            <Pagination
              className="px-5 pb-4"
              page={list.page}
              pageSize={list.pageSize}
              total={list.total}
              onPageChange={list.setPage}
            />
          </>
        )}
      </Card>
    </>
  );
}
