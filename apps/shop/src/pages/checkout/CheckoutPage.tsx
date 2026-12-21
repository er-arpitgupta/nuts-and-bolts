import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, CreditCard, Store, Truck } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { createId } from "@nb/platform/lib/id";
import { toDateInputValue } from "@nb/platform/lib/date";
import { formatAddress, countryName, type Address } from "@nb/commerce/account";
import { findBranch, formatHours } from "@nb/commerce/location";
import {
  Alert,
  Button,
  ErrorState,
  PageContainer,
  PageHeader,
  Skeleton,
  Steps,
  toast,
} from "@nb/ui";
import { track } from "@/entities/analytics";
import {
  deliveryEstimate,
  nextDayDates,
  parseDay,
  pickupReadyAt,
  shippingMethodOf,
  useCartStore,
} from "@/entities/cart";
import {
  ADULT_AGE,
  ageOn,
  findCustomerByEmail,
  useCurrentCustomer,
  useCustomersStore,
} from "@/entities/customer";
import { giftCardProblem, maskGiftCardCode, useGiftCardStore } from "@/entities/gift-card";
import { useLoyalty } from "@/entities/loyalty";
import { useCatalog } from "@/entities/product";
import { useCustomerCards, type CardInput } from "@/entities/payment-method";
import { usePointsToEarn } from "@/features/cart-pricing/usePointsToEarn";
import { useCartPricing } from "@/features/cart-pricing/useCartPricing";
import { placeOrder, type PlaceOrderResult } from "@/features/checkout-place-order/place-order";
import { EMPTY_CARD, cardFieldId, cardToSave } from "@/features/payment/card-form";
import type { ExpressResult } from "@/features/payment/ExpressCheckout";
import { instalmentPlan, isBnpl, needsThreeDSecure } from "@/features/payment/payment-rules";
import { ThreeDSecureDialog } from "@/features/payment/ThreeDSecureDialog";
import { ErrorSummary, type ErrorSummaryItem } from "@/widgets/error-summary/ErrorSummary";
import {
  fieldId,
  firstBlockingStep,
  needsAgeStep,
  parseStep,
  resolveAddress,
  stepsFor,
  validateAge,
  validateContact,
  validateDelivery,
  validatePayment,
  validateReview,
  type CheckoutStep,
  type DraftErrors,
} from "./model/draft";
import { missingAtBranch } from "./model/pickup";
import { paymentFor } from "./model/payment";
import { useCheckoutDraft } from "./model/useCheckoutDraft";
import { AgeStep } from "./ui/AgeStep";
import { CheckoutSummary } from "./ui/CheckoutSummary";
import { ContactStep } from "./ui/ContactStep";
import { DeliveryStep } from "./ui/DeliveryStep";
import { PaymentStep } from "./ui/PaymentStep";
import { ReviewStep } from "./ui/ReviewStep";

const NO_ERRORS: DraftErrors = {};

/** Guests paying with a wallet share this demo profile (signed-in customers share their own). */
const DEMO_WALLET = {
  name: "Alex Morgan",
  email: "alex.morgan@example.com",
  phone: "+1 212 555 0188",
  address: {
    label: "",
    name: "Alex Morgan",
    company: "",
    line1: "350 5th Ave",
    line2: "Suite 3300",
    city: "New York",
    region: "NY",
    postalCode: "10118",
    country: "US",
    phone: "+1 212 555 0188",
  },
};

function CheckoutSkeleton() {
  const { t } = useI18n();
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        {t("checkout.loading")}
      </p>
      <Skeleton className="mb-6 h-7 w-full max-w-xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const { t, formatMoney, formatDate, formatDateTime, locale } = useI18n();
  usePageMeta({ title: t("checkout.title"), noIndex: true });
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const customer = useCurrentCustomer();
  const cards = useCustomerCards(customer?.id);
  const { draft, update, discard } = useCheckoutDraft(customer, cards);
  const pricing = useCartPricing({ email: draft.email });
  const catalog = useCatalog();
  const loyalty = useLoyalty(customer?.id);
  const giftCodes = useCartStore((state) => state.giftCards);
  const giftMessage = useCartStore((state) => state.giftMessage);
  const giftCards = useGiftCardStore((state) => state.cards);
  const customers = useCustomersStore((state) => state.customers);
  const [now] = useState(() => new Date());
  const today = useMemo(() => toDateInputValue(now), [now]);
  const slotDates = useMemo(() => nextDayDates(now), [now]);
  const [card, setCard] = useState<CardInput>(EMPTY_CARD);
  const [password, setPassword] = useState("");
  const [revealed, setRevealed] = useState<Partial<Record<CheckoutStep, boolean>>>({});
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<MessageKey | null>(null);
  const [challenge, setChallenge] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const placingRef = useRef(false);
  const tracked = useRef(false);
  const firstStep = useRef(true);

  const items = pricing.priced.available;
  const restricted = items.filter((item) => item.product.ageRestricted);
  const storedAge = ageOn(customer?.birthDate ?? null, now);
  const ageBlocked = restricted.length > 0 && storedAge !== null && storedAge < ADULT_AGE;
  const ageCheck = needsAgeStep(restricted.length > 0, customer, now);
  const steps = stepsFor({ ageCheck });
  const step = parseStep(params.get("step"), steps);
  const stepIndex = steps.indexOf(step);

  const tenders = giftCodes.flatMap((code) => {
    const giftCard = giftCards.find((candidate) => candidate.code === code) ?? null;
    return giftCard && !giftCardProblem(giftCard, now.getTime())
      ? [{ code: giftCard.code, balance: giftCard.balance }]
      : [];
  });
  const baseOptions = {
    method: draft.method,
    points: draft.points,
    pointsBalance: loyalty.balance,
    giftCards: tenders,
  };
  const withoutFee = pricing.totalsFor(baseOptions);
  const cod = draft.payment === "cod" && withoutFee.total > 0;
  const totals = cod ? pricing.totalsFor({ ...baseOptions, cashOnDelivery: true }) : withoutFee;
  const { points: pointsToEarn } = usePointsToEarn(totals);

  const savedAddresses = useMemo(() => customer?.addresses ?? [], [customer]);
  const address = resolveAddress(draft, savedAddresses);
  const country = (address?.country ?? draft.address.country) || "US";
  const method = shippingMethodOf(draft.method);
  const branch = findBranch(draft.storeId);
  const releaseDate =
    items
      .map((item) => item.product.preorderDate)
      .filter((date): date is string => Boolean(date && Date.parse(date) > now.getTime()))
      .sort()
      .at(-1) ?? null;
  const accountRequired = !customer && items.some((item) => item.line.subscription);
  const emailTaken = !customer && Boolean(findCustomerByEmail(customers, draft.email));

  const results: Record<CheckoutStep, DraftErrors> = {
    contact: validateContact(draft),
    age: ageCheck
      ? ageBlocked
        ? { birthDate: "checkout.age.under" }
        : validateAge(draft, now)
      : NO_ERRORS,
    delivery: validateDelivery(draft, { saved: savedAddresses, slotDates }),
    payment: validatePayment(draft, { card, cards, country, charged: totals.total, now }),
    review: validateReview(draft, { password, guest: !customer, accountRequired, emailTaken }),
  };

  useEffect(() => {
    if (tracked.current || !items.length) return;
    tracked.current = true;
    track("begin_checkout", {
      value: totals.breakdown.grandTotal,
      currency: "USD",
      items: totals.breakdown.units,
    });
  }, [items.length, totals.breakdown.grandTotal, totals.breakdown.units]);

  // Move focus to the step heading when the step changes (not on the first render).
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    headingRef.current?.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  if (placed) return null;

  const header = (
    <PageHeader
      title={t("checkout.title")}
      back={{ to: "/cart", label: t("checkout.backToCart") }}
      className="mb-5"
    />
  );

  // The cart empties while the order is placed, just before the confirmation opens.
  if (placing && !items.length)
    return (
      <PageContainer>
        {header}
        <p role="status" className="text-sm text-fg-muted">
          {t("checkout.review.placing")}
        </p>
      </PageContainer>
    );
  if (pricing.isEmpty || (!items.length && pricing.catalogStatus === "success"))
    return <Navigate to="/cart" replace />;
  if (catalog.isError && !items.length)
    return (
      <PageContainer>
        {header}
        <ErrorState onRetry={() => void catalog.refetch()} />
      </PageContainer>
    );
  if (!items.length || (pricing.unresolved > 0 && catalog.isPending))
    return (
      <PageContainer>
        {header}
        <CheckoutSkeleton />
      </PageContainer>
    );

  const blocking = firstBlockingStep(step, steps, results);
  if (blocking && !placing)
    return <Navigate to={`/checkout?step=${blocking}`} replace state={{ reveal: blocking }} />;

  const reveal = revealed[step] || (location.state as { reveal?: string } | null)?.reveal === step;
  const shown = reveal ? results[step] : NO_ERRORS;
  const stepLabels = steps.map((name) => t(`checkout.step.${name}`));

  const labelFor = (key: string): string => {
    if (key.startsWith("address.")) {
      const field = key.slice(8);
      return t(
        (
          {
            name: "account.addresses.contactName",
            company: "account.addresses.company",
            line1: "account.addresses.line1",
            line2: "account.addresses.line2",
            city: "account.addresses.city",
            region: "account.addresses.region",
            postalCode: "account.addresses.postalCode",
            country: "account.addresses.country",
            phone: "account.addresses.phone",
            label: "account.addresses.label",
          } as const
        )[field as "name"] ?? "account.addresses.line1"
      );
    }
    const labels: Record<string, MessageKey> = {
      email: "common.email",
      phone: "checkout.contact.phone",
      birthDate: "checkout.age.birthDate",
      addressId: "checkout.address.title",
      slotDate: "checkout.slot.date",
      slotWindow: "checkout.slot.window",
      storeId: "checkout.store.title",
      payment: "payments.methodsLabel",
      savedCardId: "payments.saved.title",
      "card.number": "payments.card.number",
      "card.expiry": "payments.card.expiry",
      "card.cvc": "payments.card.cvc",
      "card.name": "payments.card.name",
      upiId: "payments.upi.id",
      idealBank: "payments.ideal.bank",
      password: "checkout.review.password",
      acceptTerms: "checkout.review.title",
    };
    return t(labels[key] ?? "checkout.review.title");
  };
  const domId = (key: string) =>
    key.startsWith("card.")
      ? cardFieldId("checkout", key.slice(5) as keyof CardInput)
      : fieldId(key);
  const summaryItems: ErrorSummaryItem[] = Object.entries(shown).map(([key, error]) => ({
    id: domId(key),
    label: labelFor(key),
    error: t(error!, { age: ADULT_AGE }),
  }));

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      contentRef.current
        ?.querySelector<HTMLElement>('[data-invalid="true"], [aria-invalid="true"]')
        ?.focus()
    );

  const goTo = (next: CheckoutStep) => setParams({ step: next });

  const saveNewAddress = () => {
    if (!customer || draft.addressId !== null || !draft.saveAddress || !address) return;
    const saved: Address = { ...address, id: createId("adr") };
    useCustomersStore.getState().update(customer.id, (current) => ({
      ...current,
      addresses: [...current.addresses, saved],
      defaultAddressId: current.defaultAddressId ?? saved.id,
    }));
    update({ addressId: saved.id });
  };

  const continueFrom = (current: CheckoutStep) => {
    if (Object.keys(results[current]).length) {
      setRevealed((state) => ({ ...state, [current]: true }));
      focusFirstError();
      return;
    }
    if (current === "delivery") saveNewAddress();
    if (current === "payment")
      track("add_payment_info", {
        payment_type: paymentFor(draft, { card, cards, email: draft.email }).method,
        value: totals.total,
        currency: "USD",
      });
    const next = steps[steps.indexOf(current) + 1];
    if (next) goTo(next);
  };

  const onExpress = (result: ExpressResult) => {
    const defaultAddress = savedAddresses.find((saved) => saved.id === customer?.defaultAddressId);
    update({
      email: customer ? draft.email : result.email,
      phone: draft.phone || result.phone,
      express: result.wallet,
      payment: result.wallet,
      method: draft.method === "click_collect" ? "standard" : draft.method,
      ...(defaultAddress
        ? { addressId: defaultAddress.id }
        : {
            addressId: null,
            address: { ...result.address, name: result.name, phone: result.phone },
          }),
    });
    toast.success(t("payments.express.done", { method: t(`payments.method.${result.wallet}`) }));
    goTo("review");
  };

  const estimatedDelivery = (): string => {
    if (draft.method === "click_collect" && branch)
      return pickupReadyAt(branch, now, {
        transfer: missingAtBranch(items, branch.id) > 0,
      }).toISOString();
    if (method.slots && draft.slotDate) return parseDay(draft.slotDate).toISOString();
    return deliveryEstimate(draft.method, now, { releaseDate }).to.toISOString();
  };

  const submit = async () => {
    if (placingRef.current) return;
    placingRef.current = true;
    setPlacing(true);
    setPlaceError(null);
    const payment = paymentFor(draft, { card, cards, email: draft.email });
    const result = await placeOrder({
      attemptId: draft.attemptId,
      customer,
      contact: {
        name: address?.name || customer?.name || "",
        email: draft.email,
        phone: draft.phone || address?.phone || "",
        marketing: draft.marketing,
      },
      createAccount:
        !customer && (draft.createAccount || accountRequired) && !emailTaken ? { password } : null,
      birthDate: ageCheck ? draft.birthDate : null,
      items,
      unavailable: pricing.priced.unavailable,
      gifts: pricing.priced.gifts,
      applied: pricing.priced.promotions.applied,
      totals,
      fulfilment: {
        method: draft.method,
        slot: method.slots ? { date: draft.slotDate, window: draft.slotWindow } : null,
        storeId: draft.method === "click_collect" ? draft.storeId : null,
        estimatedDelivery: estimatedDelivery(),
      },
      shippingAddress: method.delivers ? address : null,
      billingAddress: address,
      payment,
      saveCard: customer && draft.payment === "card" && draft.saveCard ? cardToSave(card) : null,
      giftMessage,
    }).catch((): PlaceOrderResult => ({ ok: false, error: "checkout.error.generic" }));
    if (!result.ok) {
      placingRef.current = false;
      setPlacing(false);
      setPlaceError(result.error);
      return;
    }
    setPlaced(true);
    discard();
    void navigate(`/checkout/confirmation/${result.order.number}`, {
      replace: true,
      state: {
        pointsEarned: result.pointsEarned,
        tierUpgrade: result.tierUpgrade,
        createdAccount: result.createdAccount,
      },
    });
  };

  const place = () => {
    if (placingRef.current) return;
    if (Object.keys(results.review).length) {
      setRevealed((state) => ({ ...state, review: true }));
      focusFirstError();
      return;
    }
    const { method: paymentMethod } = paymentFor(draft, { card, cards, email: draft.email });
    if (needsThreeDSecure(paymentMethod, totals.total)) {
      setChallenge(createId("3ds"));
      return;
    }
    void submit();
  };

  const deliveryText = (() => {
    if (draft.method === "click_collect" && branch)
      return t("checkout.delivery.readyBy", {
        date: formatDateTime(
          pickupReadyAt(branch, now, { transfer: missingAtBranch(items, branch.id) > 0 })
        ),
      });
    if (method.slots && draft.slotDate)
      return t("orders.detail.slot", {
        date: formatDate(parseDay(draft.slotDate)),
        window: formatHours(draft.slotWindow, locale) ?? "",
      });
    if (method.slots) return undefined;
    const estimate = deliveryEstimate(draft.method, now, { releaseDate });
    return t("checkout.delivery.arrives", {
      from: formatDate(estimate.from),
      to: formatDate(estimate.to),
    });
  })();

  const payment = paymentFor(draft, { card, cards, email: draft.email });
  const paymentText =
    totals.total <= 0
      ? t("payments.methodHint.gift_card")
      : payment.method === "card" && payment.detail
        ? payment.detail
        : t(`payments.method.${payment.method}`);
  const plan = totals.total > 0 && isBnpl(payment.method) ? instalmentPlan(totals.total, now) : [];
  const tenderText = [
    plan.length
      ? t("payments.bnpl.schedule", {
          count: plan.length,
          amount: formatMoney(plan[plan.length - 1]!.amount),
        })
      : null,
    totals.points > 0
      ? t("payments.points.applied", { points: totals.breakdown.pointsRedeemed })
      : null,
    ...totals.breakdown.giftCards
      .filter((tender) => tender.amount > 0)
      .map((tender) => t("payments.giftCard.applied", { code: maskGiftCardCode(tender.code) })),
  ].filter(Boolean);

  return (
    <PageContainer>
      {header}
      <nav aria-label={t("checkout.progress")} className="mb-6 flex flex-col gap-2">
        <Steps steps={stepLabels} current={stepIndex} className="max-w-2xl" />
        <p className="text-xs font-medium text-fg-muted sm:sr-only" aria-live="polite">
          {t("checkout.stepOf", {
            step: stepIndex + 1,
            total: steps.length,
            name: stepLabels[stepIndex]!,
          })}
        </p>
      </nav>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <aside aria-label={t("checkout.summary.title")} className="lg:order-2">
          <CheckoutSummary
            pricing={pricing}
            totals={totals}
            method={draft.method}
            deliveryHint={deliveryText}
          />
        </aside>
        <div
          ref={contentRef}
          key={step}
          className="flex min-w-0 animate-fade-up flex-col gap-5 lg:order-1"
        >
          {pricing.priced.unavailable.length > 0 && (
            <Alert
              tone="warning"
              title={t("cart.unavailable.title", { count: pricing.priced.unavailable.length })}
            >
              {t("cart.unavailable.body")}
            </Alert>
          )}
          <ErrorSummary items={summaryItems} className="" />

          {step === "contact" && (
            <ContactStep
              draft={draft}
              update={update}
              errors={shown}
              customer={customer}
              expressContact={
                customer
                  ? {
                      name: customer.name,
                      email: customer.email,
                      phone: customer.phone,
                      address: savedAddresses.find(
                        (saved) => saved.id === customer.defaultAddressId
                      ) ??
                        savedAddresses[0] ?? {
                          ...DEMO_WALLET.address,
                          name: customer.name,
                          phone: customer.phone,
                        },
                    }
                  : DEMO_WALLET
              }
              onExpress={onExpress}
              headingRef={headingRef}
            />
          )}
          {step === "age" && (
            <AgeStep
              draft={draft}
              update={update}
              errors={shown}
              titles={restricted.map((item) => item.product.title)}
              blocked={ageBlocked}
              today={today}
              headingRef={headingRef}
            />
          )}
          {step === "delivery" && (
            <DeliveryStep
              draft={draft}
              update={update}
              errors={shown}
              customer={customer}
              items={items}
              freeShipping={pricing.priced.promotions.freeShipping}
              threshold={pricing.threshold}
              now={now}
              slotDates={slotDates}
              releaseDate={releaseDate}
              headingRef={headingRef}
            />
          )}
          {step === "payment" && (
            <PaymentStep
              draft={draft}
              update={update}
              errors={shown}
              signedIn={Boolean(customer)}
              cards={cards}
              card={card}
              onCardChange={setCard}
              totals={totals}
              country={country}
              pointsBalance={loyalty.balance}
              now={now}
              headingRef={headingRef}
            />
          )}
          {step === "review" && (
            <ReviewStep
              draft={draft}
              update={update}
              errors={shown}
              guest={!customer}
              contact={
                <>
                  <span className="block">{draft.email}</span>
                  {draft.phone && (
                    <span className="block text-fg-muted tabular-nums">{draft.phone}</span>
                  )}
                </>
              }
              delivery={
                <>
                  <span className="flex items-center gap-1.5 font-medium">
                    {draft.method === "click_collect" ? (
                      <Store className="size-4 text-fg-subtle" aria-hidden="true" />
                    ) : (
                      <Truck className="size-4 text-fg-subtle" aria-hidden="true" />
                    )}
                    {t(`orders.fulfilment.${draft.method}`)}
                  </span>
                  {deliveryText && <span className="block text-fg-muted">{deliveryText}</span>}
                  {draft.method === "click_collect" && branch ? (
                    <span className="block text-fg-muted">{branch.name}</span>
                  ) : (
                    address && (
                      <span className="block text-fg-muted">
                        {address.name} ·{" "}
                        {formatAddress({
                          ...address,
                          country: countryName(address.country, locale),
                        })}
                      </span>
                    )
                  )}
                </>
              }
              payment={
                <>
                  <span className="flex items-center gap-1.5 font-medium">
                    <CreditCard className="size-4 text-fg-subtle" aria-hidden="true" />
                    {paymentText}
                  </span>
                  {tenderText.length > 0 && (
                    <span className="block text-fg-muted">{tenderText.join(" · ")}</span>
                  )}
                </>
              }
              items={items}
              gifts={pricing.priced.gifts}
              giftMessage={giftMessage}
              ageVerified={restricted.length > 0}
              accountRequired={accountRequired}
              emailTaken={emailTaken}
              password={password}
              onPasswordChange={setPassword}
              pointsToEarn={pointsToEarn}
              total={formatMoney(totals.total)}
              placing={placing}
              placeError={placeError}
              onEdit={goTo}
              onPlace={place}
              headingRef={headingRef}
            />
          )}

          {step !== "review" && (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              {stepIndex === 0 ? (
                <Button
                  variant="ghost"
                  onClick={() => void navigate("/cart")}
                  icon={<ArrowLeft className="flip-rtl" aria-hidden="true" />}
                >
                  {t("checkout.backToCart")}
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  onClick={() => goTo(steps[stepIndex - 1]!)}
                  icon={<ArrowLeft className="flip-rtl" aria-hidden="true" />}
                >
                  {t("checkout.back")}
                </Button>
              )}
              <Button
                size="lg"
                onClick={() => continueFrom(step)}
                disabled={step === "age" && ageBlocked}
              >
                {t("checkout.continueTo", { step: stepLabels[stepIndex + 1] ?? "" })}
                <ArrowRight className="flip-rtl" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      </div>

      <ThreeDSecureDialog
        key={challenge ?? "idle"}
        open={challenge !== null}
        amount={totals.total}
        onApprove={() => {
          setChallenge(null);
          void submit();
        }}
        onCancel={() => {
          setChallenge(null);
          setPlaceError("payments.threeDs.declined");
        }}
      />
    </PageContainer>
  );
}
