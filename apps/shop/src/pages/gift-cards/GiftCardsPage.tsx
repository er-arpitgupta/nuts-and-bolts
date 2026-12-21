import { useState } from "react";
import { Gift } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { toDateInputValue } from "@nb/platform/lib/date";
import { Badge, Card, PageContainer, PageHeader, Tabs } from "@nb/ui";
import { useCurrentCustomer } from "@/entities/customer";
import {
  GIFT_CARD_MAX,
  GIFT_CARD_MIN,
  maskGiftCardCode,
  useCustomerGiftCards,
} from "@/entities/gift-card";
import { BuyGiftCard } from "./ui/BuyGiftCard";
import { CheckBalance } from "./ui/CheckBalance";

const TABS = ["buy", "balance"] as const;

function MyGiftCards({ customerId, email }: { customerId: string; email: string }) {
  const { t, formatMoney } = useI18n();
  const cards = useCustomerGiftCards(customerId, email);
  if (!cards.length) return null;
  return (
    <section aria-labelledby="my-gift-cards" className="mt-12">
      <h2 id="my-gift-cards" className="mb-3 text-lg font-semibold text-fg">
        {t("giftcards.mine.title")}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <li key={card.id}>
            <Card className="flex items-center gap-3 p-4">
              <span
                className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg"
                aria-hidden="true"
              >
                <Gift className="size-5" />
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="block font-mono font-medium text-fg">
                  {maskGiftCardCode(card.code)}
                </span>
                <span className="block text-xs text-fg-muted">
                  {card.source === "store_credit"
                    ? t("giftcards.mine.storeCredit")
                    : card.purchaserId === customerId
                      ? t("giftcards.mine.sentTo", { name: card.recipientName })
                      : t("giftcards.mine.received")}
                </span>
              </span>
              <Badge tone={card.balance > 0 ? "success" : "neutral"}>
                {t("giftcards.mine.balance", {
                  amount: formatMoney(card.balance, { currency: "USD" }),
                })}
              </Badge>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function GiftCardsPage() {
  const { t, formatMoney } = useI18n();
  usePageMeta({ title: t("giftcards.title"), description: t("giftcards.metaDescription") });
  const customer = useCurrentCustomer();
  const [query, setQuery] = useUrlState({ tab: param.enum(TABS, "buy") });
  const [now] = useState(() => Date.now());
  const today = toDateInputValue(new Date(now));

  return (
    <PageContainer>
      <PageHeader
        title={t("giftcards.title")}
        description={t("giftcards.hero.body", {
          min: formatMoney(GIFT_CARD_MIN, { currency: "USD" }),
          max: formatMoney(GIFT_CARD_MAX, { currency: "USD" }),
        })}
        breadcrumbs={[{ label: t("common.home"), to: "/" }, { label: t("giftcards.title") }]}
      />
      <p className="-mt-3 mb-6 text-lg font-medium text-fg">{t("giftcards.hero.title")}</p>
      <Tabs
        label={t("giftcards.tabs.label")}
        value={query.tab}
        onValueChange={(tab) => setQuery({ tab }, { replace: true })}
        tabs={[
          {
            value: "buy",
            label: t("giftcards.tabs.buy"),
            content: <BuyGiftCard customer={customer} today={today} />,
          },
          {
            value: "balance",
            label: t("giftcards.tabs.balance"),
            content: <CheckBalance now={now} />,
          },
        ]}
      />
      {customer && <MyGiftCards customerId={customer.id} email={customer.email} />}
    </PageContainer>
  );
}
