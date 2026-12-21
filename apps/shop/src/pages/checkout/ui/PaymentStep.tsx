import type { Ref } from "react";
import { Banknote, CreditCard, Landmark, Smartphone, Wallet } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { countryName } from "@nb/commerce/account";
import { Alert, Button, Checkbox, Field, Input, Select } from "@nb/ui";
import { COD_FEE, type CartTotals } from "@/entities/cart";
import {
  cardLabel,
  expiryLabel,
  isExpired,
  type CardInput,
  type SavedCard,
} from "@/entities/payment-method";
import { BnplSchedule } from "@/features/payment/BnplSchedule";
import { CardBrandMark } from "@/features/payment/CardBrandMark";
import { CardFields } from "@/features/payment/CardFields";
import {
  BNPL_MAX,
  BNPL_MIN,
  CHECKOUT_METHODS,
  IDEAL_BANKS,
  isBnpl,
  isListed,
  unavailableReason,
  type CheckoutMethod,
} from "@/features/payment/payment-rules";
import { fieldId, type CheckoutDraft, type DraftErrors } from "../model/draft";
import { ChoiceGroup, RadioCard } from "@/widgets/choice-cards/ChoiceCards";
import { StepSection } from "./CheckoutParts";
import { GiftCardsField } from "./GiftCardsField";
import { PointsField } from "./PointsField";

const METHOD_ICON: Record<CheckoutMethod, typeof CreditCard> = {
  card: CreditCard,
  paypal: Wallet,
  klarna: Wallet,
  afterpay: Wallet,
  upi: Smartphone,
  ideal: Landmark,
  cod: Banknote,
};

export function PaymentStep({
  draft,
  update,
  errors,
  signedIn,
  cards,
  card,
  onCardChange,
  totals,
  country,
  pointsBalance,
  now,
  headingRef,
}: {
  draft: CheckoutDraft;
  update: (patch: Partial<CheckoutDraft>) => void;
  errors: DraftErrors;
  signedIn: boolean;
  cards: readonly SavedCard[];
  card: CardInput;
  onCardChange: (card: CardInput) => void;
  totals: CartTotals;
  /** Country of the delivery or billing address (local methods depend on it). */
  country: string;
  pointsBalance: number;
  now: Date;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const { t, formatMoney, locale } = useI18n();
  const error = (key: string) => (errors[key] ? t(errors[key]!) : undefined);
  const charged = totals.total;
  const covered = charged <= 0;
  const wallet =
    draft.payment === "apple_pay" || draft.payment === "google_pay" ? draft.payment : null;
  const cardErrors = {
    number: error("card.number"),
    expiry: error("card.expiry"),
    cvc: error("card.cvc"),
    name: error("card.name"),
  };
  const reasonText = (method: CheckoutMethod) => {
    const reason = unavailableReason(method, { country, fulfilment: draft.method, total: charged });
    if (reason === "bnplRange")
      return t("payments.bnpl.unavailable", {
        min: formatMoney(BNPL_MIN),
        max: formatMoney(BNPL_MAX),
      });
    if (reason === "pickup") return t("payments.cod.pickup");
    if (reason === "onlyIN") return t("payments.onlyIn", { country: countryName("IN", locale) });
    if (reason === "onlyNL") return t("payments.onlyIn", { country: countryName("NL", locale) });
    return null;
  };

  return (
    <>
      <StepSection
        title={t("checkout.payment.title")}
        description={t("checkout.payment.description")}
        headingRef={headingRef}
      >
        {covered ? (
          <Alert tone="success">{t("checkout.payment.covered")}</Alert>
        ) : wallet ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary bg-primary-soft/40 p-4">
            <p className="flex items-center gap-2 font-medium text-fg">
              <Wallet className="size-4 text-primary" aria-hidden="true" />
              {t("checkout.payment.express", { method: t(`payments.method.${wallet}`) })}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => update({ payment: "card", express: null })}
            >
              {t("checkout.payment.expressChange")}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <ChoiceGroup
              legend={t("payments.methodsLabel")}
              legendHidden
              id={fieldId(draft.payment === "saved" ? "savedCardId" : "payment")}
              error={error("payment") ?? error("savedCardId")}
            >
              {cards.length > 0 && (
                <p className="text-sm font-medium text-fg">{t("payments.saved.title")}</p>
              )}
              {cards.map((saved) => {
                const expired = isExpired(saved.expMonth, saved.expYear, now);
                return (
                  <RadioCard
                    key={saved.id}
                    name="checkout-payment"
                    value={`saved:${saved.id}`}
                    checked={draft.payment === "saved" && draft.savedCardId === saved.id}
                    disabled={expired}
                    onChange={() => update({ payment: "saved", savedCardId: saved.id })}
                    aside={saved.isDefault ? t("payments.saved.default") : undefined}
                  >
                    <span className="flex items-center gap-2 font-medium text-fg">
                      <CardBrandMark brand={saved.brand} />
                      {cardLabel(saved.brand, saved.last4)}
                    </span>
                    <span className="mt-0.5 block text-sm text-fg-muted">
                      {saved.holder} ·{" "}
                      {expired
                        ? t("payments.saved.expired")
                        : t("payments.saved.expires", {
                            date: expiryLabel(saved.expMonth, saved.expYear),
                          })}
                    </span>
                  </RadioCard>
                );
              })}
              {CHECKOUT_METHODS.filter((method) => isListed(method, country)).map((method) => {
                const Icon = METHOD_ICON[method];
                const reason = reasonText(method);
                return (
                  <RadioCard
                    key={method}
                    name="checkout-payment"
                    value={method}
                    checked={draft.payment === method}
                    disabled={Boolean(reason)}
                    onChange={() => update({ payment: method })}
                    aside={method === "cod" ? `+${formatMoney(COD_FEE)}` : undefined}
                  >
                    <span className="flex items-center gap-2 font-medium text-fg">
                      <Icon className="size-4 text-fg-subtle" aria-hidden="true" />
                      {method === "card" && cards.length
                        ? t("payments.saved.useNew")
                        : t(`payments.method.${method}`)}
                    </span>
                    <span className="mt-0.5 block text-sm text-fg-muted">
                      {reason ??
                        (method === "cod"
                          ? t("payments.methodHint.cod", { fee: formatMoney(COD_FEE) })
                          : t(`payments.methodHint.${method}`))}
                    </span>
                  </RadioCard>
                );
              })}
            </ChoiceGroup>

            {draft.payment === "card" && (
              <div className="flex animate-fade-in flex-col gap-4 rounded-xl border border-border p-4">
                <CardFields
                  value={card}
                  onChange={onCardChange}
                  errors={cardErrors}
                  idPrefix="checkout"
                />
                <p className="text-xs text-fg-subtle">{t("payments.card.testHint")}</p>
                {signedIn && (
                  <Checkbox
                    checked={draft.saveCard}
                    onChange={(event) => update({ saveCard: event.target.checked })}
                    label={t("payments.card.save")}
                    description={t("payments.card.saveHint")}
                  />
                )}
              </div>
            )}
            {isBnpl(draft.payment) && (
              <BnplSchedule
                total={charged}
                start={now}
                provider={t(`payments.method.${draft.payment}`)}
                className="animate-fade-in"
              />
            )}
            {draft.payment === "paypal" && (
              <p className="animate-fade-in rounded-xl bg-surface-2 p-4 text-sm text-fg-muted">
                {t("payments.paypal.note")}
              </p>
            )}
            {draft.payment === "upi" && (
              <Field
                id={fieldId("upiId")}
                label={t("payments.upi.id")}
                hint={t("payments.upi.idHint")}
                error={error("upiId")}
                required
                className="max-w-sm animate-fade-in"
              >
                <Input
                  value={draft.upiId}
                  onChange={(event) => update({ upiId: event.target.value.trim() })}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={80}
                />
              </Field>
            )}
            {draft.payment === "ideal" && (
              <Field
                id={fieldId("idealBank")}
                label={t("payments.ideal.bank")}
                error={error("idealBank")}
                required
                className="max-w-sm animate-fade-in"
              >
                <Select
                  value={draft.idealBank}
                  onValueChange={(idealBank) => update({ idealBank })}
                  placeholder={t("payments.ideal.choose")}
                  options={IDEAL_BANKS.map((bank) => ({ value: bank, label: bank }))}
                />
              </Field>
            )}
          </div>
        )}
      </StepSection>

      <StepSection title={t("payments.tenders")}>
        <div className="grid gap-6 md:grid-cols-2">
          <GiftCardsField tenders={totals.breakdown.giftCards} now={now.getTime()} />
          <PointsField
            signedIn={signedIn}
            balance={pointsBalance}
            maxPoints={totals.breakdown.maxPoints}
            value={Math.min(draft.points, totals.breakdown.maxPoints)}
            onChange={(points) => update({ points })}
          />
        </div>
      </StepSection>
    </>
  );
}
