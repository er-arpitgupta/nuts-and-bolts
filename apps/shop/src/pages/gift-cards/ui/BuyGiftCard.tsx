import { useId, useState, type FormEvent } from "react";
import { ArrowLeft, Copy, CreditCard, Gift, Lock } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { simulateLatency } from "@nb/platform/lib/async";
import { formatMoney as formatUsd } from "@nb/platform/lib/money";
import { isValidEmail, firstName } from "@nb/commerce/account";
import { Alert, Button, Card, Field, Input, Steps, Textarea, toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import { findCustomerByEmail, useCustomersStore, type Customer } from "@/entities/customer";
import {
  GIFT_CARD_DESIGNS,
  GIFT_CARD_MAX,
  GIFT_CARD_MESSAGE_MAX,
  GIFT_CARD_MIN,
  GIFT_CARD_PRESETS,
  giftCardActions,
  giftCardAmountError,
  type GiftCard,
  type GiftCardDesign,
} from "@/entities/gift-card";
import { notify } from "@/entities/notification";
import { validateCard, type CardInput } from "@/entities/payment-method";
import { parseDay } from "@/entities/cart";
import { CardFields } from "@/features/payment/CardFields";
import { CARD_FIELDS, EMPTY_CARD, cardFieldId } from "@/features/payment/card-form";
import { ErrorSummary } from "@/widgets/error-summary/ErrorSummary";
import { GiftCardArt } from "./GiftCardArt";

interface Details {
  preset: string;
  custom: string;
  design: GiftCardDesign;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  message: string;
  deliverOn: string;
}

type FieldName = "amount" | "recipientName" | "recipientEmail" | "senderName" | "deliverOn";

export function BuyGiftCard({ customer, today }: { customer: Customer | null; today: string }) {
  const { t, formatMoney, formatDate } = useI18n();
  const prefix = useId();
  const customers = useCustomersStore((state) => state.customers);
  const [phase, setPhase] = useState<"details" | "payment" | "done">("details");
  const [details, setDetails] = useState<Details>({
    preset: "50",
    custom: "",
    design: "celebrate",
    recipientName: "",
    recipientEmail: "",
    senderName: customer?.name ?? "",
    message: "",
    deliverOn: today,
  });
  const [errors, setErrors] = useState<Partial<Record<FieldName, MessageKey>>>({});
  const [card, setCard] = useState<CardInput>(EMPTY_CARD);
  const [cardErrors, setCardErrors] = useState<Partial<Record<keyof CardInput, string>>>({});
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<GiftCard | null>(null);
  const amount = details.preset === "custom" ? Number(details.custom) : Number(details.preset);
  const id = (field: FieldName) => `${prefix}-${field}`;
  const set = <K extends keyof Details>(key: K, value: Details[K]) => {
    setDetails((current) => ({ ...current, [key]: value }));
    const field = key === "preset" || key === "custom" ? "amount" : key;
    if (errors[field as FieldName])
      setErrors(({ [field as FieldName]: _removed, ...rest }) => rest);
  };
  const labels: Record<FieldName, string> = {
    amount: t("giftcards.buy.amount"),
    recipientName: t("giftcards.buy.recipientName"),
    recipientEmail: t("giftcards.buy.recipientEmail"),
    senderName: t("giftcards.buy.senderName"),
    deliverOn: t("giftcards.buy.deliverOn"),
  };
  const message = (field: FieldName) =>
    errors[field]
      ? t(errors[field]!, {
          min: formatMoney(GIFT_CARD_MIN, { currency: "USD" }),
          max: formatMoney(GIFT_CARD_MAX, { currency: "USD" }),
        })
      : undefined;

  const toPayment = (event: FormEvent) => {
    event.preventDefault();
    const found: typeof errors = {};
    const amountError = giftCardAmountError(amount);
    if (amountError) found.amount = amountError;
    if (!details.recipientName.trim()) found.recipientName = "validation.required";
    if (!details.recipientEmail.trim()) found.recipientEmail = "validation.required";
    else if (!isValidEmail(details.recipientEmail)) found.recipientEmail = "validation.email";
    if (!details.senderName.trim()) found.senderName = "validation.required";
    if (!details.deliverOn) found.deliverOn = "validation.required";
    else if (details.deliverOn < today) found.deliverOn = "giftcards.buy.deliverOnPast";
    setErrors(found);
    const first = (Object.keys(labels) as FieldName[]).find((field) => found[field]);
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    setPhase("payment");
  };

  const pay = async (event: FormEvent) => {
    event.preventDefault();
    const found = validateCard(card);
    setCardErrors(
      Object.fromEntries(Object.entries(found).map(([key, value]) => [key, t(value!)]))
    );
    const first = CARD_FIELDS.find((field) => found[field]);
    if (first) {
      document.getElementById(cardFieldId("giftcard", first))?.focus();
      return;
    }
    setBusy(true);
    await simulateLatency(900);
    const recipient = findCustomerByEmail(customers, details.recipientEmail);
    const giftCard = giftCardActions.issue({
      amount,
      design: details.design,
      recipientName: details.recipientName.trim(),
      recipientEmail: details.recipientEmail,
      senderName: details.senderName.trim(),
      message: details.message.trim(),
      purchaserId: customer?.id ?? null,
      ownerId: recipient?.id ?? null,
      deliverOn: details.deliverOn,
    });
    if (recipient)
      notify(
        [recipient.id],
        "gift_card_received",
        { name: firstName(details.senderName), amount: formatUsd(amount, "USD", "en-US") },
        "/gift-cards?tab=balance"
      );
    track("purchase", {
      transaction_id: giftCard.id,
      value: amount,
      currency: "USD",
      items: 1,
      item_ids: "gift_card",
      payment_type: "card",
    });
    setBusy(false);
    setIssued(giftCard);
    setPhase("done");
    setCard(EMPTY_CARD);
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(t("common.copied"));
    } catch {
      /* the code stays visible and selectable */
    }
  };

  const reset = () => {
    setIssued(null);
    setDetails((current) => ({ ...current, recipientName: "", recipientEmail: "", message: "" }));
    setPhase("details");
  };

  const summary = (Object.keys(labels) as FieldName[])
    .filter((field) => errors[field])
    .map((field) => ({ id: id(field), label: labels[field], error: message(field)! }));

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-5">
        {phase !== "done" && (
          <Steps
            steps={[t("giftcards.buy.stepDetails"), t("giftcards.buy.stepPayment")]}
            current={phase === "details" ? 0 : 1}
            className="max-w-md"
          />
        )}
        {phase === "details" && (
          <form noValidate onSubmit={toPayment} className="flex animate-fade-up flex-col gap-5">
            <ErrorSummary items={summary} className="" />
            <fieldset
              id={id("amount")}
              tabIndex={-1}
              className="flex flex-col gap-2 focus:outline-none"
            >
              <legend className="mb-2 text-sm font-medium text-fg">
                {t("giftcards.buy.amount")}
              </legend>
              <div className="flex flex-wrap gap-2">
                {[...GIFT_CARD_PRESETS.map(String), "custom"].map((value) => (
                  <label
                    key={value}
                    className="cursor-pointer rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:border-border-strong has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary-soft-fg has-focus-visible:ring-2 has-focus-visible:ring-ring"
                  >
                    <input
                      type="radio"
                      name="gift-amount"
                      value={value}
                      checked={details.preset === value}
                      onChange={() => set("preset", value)}
                      className="sr-only"
                    />
                    {value === "custom"
                      ? t("giftcards.buy.custom")
                      : formatMoney(Number(value), { currency: "USD" })}
                  </label>
                ))}
              </div>
              {details.preset === "custom" && (
                <Field
                  label={t("giftcards.buy.custom")}
                  hint={t("giftcards.buy.customHint", {
                    min: formatMoney(GIFT_CARD_MIN, { currency: "USD" }),
                    max: formatMoney(GIFT_CARD_MAX, { currency: "USD" }),
                  })}
                  error={message("amount")}
                  className="max-w-48 animate-fade-in"
                >
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={GIFT_CARD_MIN}
                    max={GIFT_CARD_MAX}
                    step={1}
                    value={details.custom}
                    onChange={(event) => set("custom", event.target.value)}
                    startAdornment={<span className="text-sm">$</span>}
                  />
                </Field>
              )}
              {details.preset !== "custom" && errors.amount && (
                <p role="alert" className="text-sm font-medium text-danger">
                  {message("amount")}
                </p>
              )}
            </fieldset>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium text-fg">
                {t("giftcards.buy.design")}
              </legend>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {GIFT_CARD_DESIGNS.map((design) => (
                  <label
                    key={design}
                    className="flex cursor-pointer flex-col gap-1.5 rounded-xl border border-border p-1.5 text-center text-xs font-medium text-fg-muted transition-colors hover:border-border-strong has-checked:border-primary has-checked:text-fg has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
                  >
                    <input
                      type="radio"
                      name="gift-design"
                      value={design}
                      checked={details.design === design}
                      onChange={() => set("design", design)}
                      className="sr-only"
                    />
                    <GiftCardArt design={design} amount={null} compact />
                    {t(`giftcards.design.${design}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id={id("recipientName")}
                label={t("giftcards.buy.recipientName")}
                error={message("recipientName")}
                required
              >
                <Input
                  value={details.recipientName}
                  maxLength={80}
                  onChange={(event) => set("recipientName", event.target.value)}
                />
              </Field>
              <Field
                id={id("recipientEmail")}
                label={t("giftcards.buy.recipientEmail")}
                error={message("recipientEmail")}
                required
              >
                <Input
                  type="email"
                  inputMode="email"
                  value={details.recipientEmail}
                  maxLength={120}
                  onChange={(event) => set("recipientEmail", event.target.value)}
                />
              </Field>
              <Field
                id={id("senderName")}
                label={t("giftcards.buy.senderName")}
                error={message("senderName")}
                required
              >
                <Input
                  autoComplete="name"
                  value={details.senderName}
                  maxLength={80}
                  onChange={(event) => set("senderName", event.target.value)}
                />
              </Field>
              <Field
                id={id("deliverOn")}
                label={t("giftcards.buy.deliverOn")}
                hint={t("giftcards.buy.deliverOnHint")}
                error={message("deliverOn")}
                required
              >
                <Input
                  type="date"
                  min={today}
                  value={details.deliverOn}
                  onChange={(event) => set("deliverOn", event.target.value)}
                />
              </Field>
              <Field
                label={t("giftcards.buy.message")}
                hint={t("giftcards.buy.messageHint", { count: GIFT_CARD_MESSAGE_MAX })}
                className="sm:col-span-2"
              >
                <Textarea
                  rows={3}
                  value={details.message}
                  maxLength={GIFT_CARD_MESSAGE_MAX}
                  onChange={(event) => set("message", event.target.value)}
                />
              </Field>
            </div>
            <Button
              type="submit"
              size="lg"
              icon={<CreditCard aria-hidden="true" />}
              className="self-start"
            >
              {t("giftcards.buy.continue")}
            </Button>
          </form>
        )}
        {phase === "payment" && (
          <form
            noValidate
            onSubmit={(event) => void pay(event)}
            className="flex animate-fade-up flex-col gap-5"
          >
            <h2 className="text-lg font-semibold text-fg">{t("giftcards.buy.payTitle")}</h2>
            <p className="text-sm text-fg-muted">
              {t("giftcards.buy.payFor", {
                amount: formatMoney(amount, { currency: "USD" }),
                name: details.recipientName,
              })}
            </p>
            <Card className="p-4">
              <CardFields value={card} onChange={setCard} errors={cardErrors} idPrefix="giftcard" />
              <p className="mt-3 text-xs text-fg-subtle">{t("payments.card.testHint")}</p>
            </Card>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                icon={<ArrowLeft className="flip-rtl" aria-hidden="true" />}
                onClick={() => setPhase("details")}
                disabled={busy}
              >
                {t("giftcards.buy.edit")}
              </Button>
              <Button type="submit" size="lg" loading={busy} icon={<Lock aria-hidden="true" />}>
                {busy
                  ? t("giftcards.buy.paying")
                  : t("giftcards.buy.pay", { amount: formatMoney(amount, { currency: "USD" }) })}
              </Button>
            </div>
          </form>
        )}
        {phase === "done" && issued && (
          <div className="flex animate-fade-up flex-col gap-4" role="status">
            <Alert tone="success" title={t("giftcards.buy.successTitle")}>
              {t("giftcards.buy.successBody", {
                name: issued.recipientName,
                amount: formatMoney(issued.initialBalance, { currency: "USD" }),
                email: issued.recipientEmail,
                date: formatDate(parseDay(issued.deliverOn), "long"),
              })}
            </Alert>
            <Card className="flex flex-col gap-2 p-5">
              <p className="text-xs font-medium tracking-wide text-fg-subtle uppercase">
                {t("giftcards.buy.code")}
              </p>
              <p className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-xl font-semibold tracking-wider text-fg select-all">
                  {issued.code}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Copy aria-hidden="true" />}
                  onClick={() => void copy(issued.code)}
                >
                  {t("giftcards.buy.copy")}
                </Button>
              </p>
              <p className="text-xs text-fg-muted">{t("giftcards.buy.demoCode")}</p>
            </Card>
            <Button
              variant="secondary"
              icon={<Gift aria-hidden="true" />}
              onClick={reset}
              className="self-start"
            >
              {t("giftcards.buy.another")}
            </Button>
          </div>
        )}
      </div>
      <div className="lg:sticky lg:top-32">
        <p className="mb-2 text-sm font-medium text-fg-muted">{t("giftcards.buy.preview")}</p>
        <GiftCardArt
          design={details.design}
          amount={Number.isFinite(amount) && amount > 0 ? amount : null}
          to={details.recipientName || undefined}
          from={details.senderName || undefined}
        />
        {details.message && (
          <p className="mt-3 rounded-xl bg-surface-2 p-3 text-sm text-fg-muted italic">
            â€œ{details.message}â€
          </p>
        )}
        <p className="mt-3 text-xs text-fg-subtle">{t("giftcards.terms")}</p>
      </div>
    </div>
  );
}
