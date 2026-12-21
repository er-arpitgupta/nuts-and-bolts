import { useMemo, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Button,
  ErrorState,
  PageContainer,
  PageHeader,
  Skeleton,
  Steps,
  buttonVariants,
} from "@nb/ui";
import { cartActions, useCart } from "@/entities/cart";
import { useInvoiceStore } from "@/entities/invoice";
import { findBranch } from "@nb/commerce/location";
import { availableCredit, needsApproval, placeOrder, useOrders } from "@/entities/order";
import { useCatalog } from "@/entities/product";
import { useCurrentCompany, useCurrentUser } from "@/entities/user";
import {
  CHECKOUT_STEPS,
  accountPayment,
  branchesWithState,
  firstBlockingStep,
  nextDayInputValue,
  parseStep,
  resolveAddresses,
  resolvePaymentMethod,
  stepIndex,
  todayInputValue,
  validateDelivery,
  validatePayment,
  validateReview,
  type CheckoutStep,
  type DraftErrors,
} from "./model/steps";
import { useCheckoutDraft, useDeliveryEstimates } from "./model/useCheckoutDraft";
import { AddressDialog } from "./ui/AddressDialog";
import { CheckoutSummary } from "./ui/CheckoutSummary";
import { DeliveryStep } from "./ui/DeliveryStep";
import { PaymentStep } from "./ui/PaymentStep";
import { ReviewStep } from "./ui/ReviewStep";

const NO_ERRORS: DraftErrors = {};

export default function CheckoutPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const catalog = useCatalog();
  const { draft, update, discard } = useCheckoutDraft(user);
  const cart = useCart({ shippingMethod: draft.shippingMethod });
  const invoices = useInvoiceStore((state) => state.invoices);
  const orders = useOrders();
  const credit = useMemo(
    () => availableCredit(company, invoices, orders),
    [company, invoices, orders]
  );
  const estimates = useDeliveryEstimates(cart.items);
  const today = useMemo(() => todayInputValue(), []);
  const branches = useMemo(() => branchesWithState(), []);
  const contentRef = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState<Partial<Record<CheckoutStep, boolean>>>({});
  const [addressFor, setAddressFor] = useState<"shipping" | "billing" | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<MessageKey | null>(null);
  const [placed, setPlaced] = useState(false);
  usePageMeta({ title: t("checkout.title"), noIndex: true });

  // The cart is cleared right after the order is placed, while we navigate to the confirmation.
  if (!user || placed) return null;
  if (cart.isEmpty) return <Navigate to="/cart" replace />;

  const step = parseStep(params.get("step"));
  const addresses = user.addresses;
  const errors = {
    delivery: validateDelivery(draft, { addresses, today }),
    payment: validatePayment(draft, { addresses, company }),
  };
  const blocking = firstBlockingStep(step, errors);
  if (blocking)
    return <Navigate to={`/checkout?step=${blocking}`} replace state={{ reveal: blocking }} />;

  const header = (
    <PageHeader
      title={t("checkout.title")}
      back={{ to: "/cart", label: t("checkout.backToCart") }}
      className="mb-5"
    />
  );

  if (catalog.isError) {
    return (
      <PageContainer>
        {header}
        <ErrorState onRetry={() => void catalog.refetch()} />
      </PageContainer>
    );
  }

  if (catalog.isPending) {
    return (
      <PageContainer aria-busy="true">
        {header}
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
      </PageContainer>
    );
  }

  const reveal = revealed[step] || (location.state as { reveal?: string } | null)?.reveal === step;
  const shownErrors = (current: CheckoutStep) =>
    current === step && reveal
      ? current === "review"
        ? validateReview(draft)
        : errors[current]
      : NO_ERRORS;
  const account = accountPayment(company, credit, cart.totals.total);
  const paymentMethod = resolvePaymentMethod(draft.paymentMethod, account.available);
  const { shipping, billing } = resolveAddresses(draft, addresses);
  const approvalLimit = needsApproval(user, cart.totals.total) ? user.orderLimit : null;
  const index = stepIndex(step);
  const stepLabels = CHECKOUT_STEPS.map((name) => t(`checkout.step.${name}`));

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      contentRef.current
        ?.querySelector<HTMLElement>('[data-invalid="true"], [aria-invalid="true"]')
        ?.focus()
    );

  const goTo = (next: CheckoutStep) => setParams({ step: next });

  const continueFrom = (current: "delivery" | "payment") => {
    if (Object.keys(errors[current]).length) {
      setRevealed((state) => ({ ...state, [current]: true }));
      focusFirstError();
      return;
    }
    goTo(current === "delivery" ? "payment" : "review");
  };

  const place = async () => {
    if (Object.keys(validateReview(draft)).length) {
      setRevealed((state) => ({ ...state, review: true }));
      focusFirstError();
      return;
    }
    if (!company) {
      setPlaceError("checkout.errors.notAllowed");
      return;
    }
    setPlacing(true);
    setPlaceError(null);
    const result = await placeOrder({
      user,
      company,
      items: cart.items,
      totals: cart.totals,
      shippingMethod: draft.shippingMethod,
      shippingAddress: shipping,
      billingAddress: billing,
      pickupBranchId: draft.shippingMethod === "pickup" ? draft.pickupBranchId : null,
      requestedDeliveryDate: draft.requestedDate || null,
      paymentMethod,
      poNumber: draft.poNumber,
      notes: draft.notes,
    });
    if (!result.ok) {
      setPlacing(false);
      setPlaceError(result.error);
      return;
    }
    setPlaced(true);
    discard();
    cartActions.clear(user.id);
    void navigate(`/checkout/confirmation/${result.order.number}`, { replace: true });
  };

  return (
    <PageContainer>
      {header}
      <nav aria-label={t("checkout.progress")} className="mb-6 flex flex-col gap-2">
        <Steps steps={stepLabels} current={index} className="max-w-2xl" />
        <p className="text-xs font-medium text-fg-muted sm:sr-only" aria-live="polite">
          {t("checkout.stepOf", {
            step: index + 1,
            total: CHECKOUT_STEPS.length,
            name: stepLabels[index]!,
          })}
        </p>
      </nav>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <div ref={contentRef} key={step} className="flex min-w-0 animate-fade-up flex-col gap-5">
          {step === "delivery" && (
            <DeliveryStep
              draft={draft}
              update={update}
              errors={shownErrors("delivery")}
              addresses={addresses}
              defaultShippingId={user.defaultShippingId}
              preferredBranchId={user.preferredBranchId}
              branches={branches}
              estimates={estimates}
              subtotal={cart.totals.subtotal}
              minDate={nextDayInputValue(today)}
              onAddAddress={() => setAddressFor("shipping")}
            />
          )}
          {step === "payment" && (
            <PaymentStep
              draft={draft}
              update={update}
              errors={shownErrors("payment")}
              company={company}
              credit={credit}
              account={account}
              paymentMethod={paymentMethod}
              total={cart.totals.total}
              addresses={addresses}
              defaultBillingId={user.defaultBillingId}
              onAddAddress={() => setAddressFor("billing")}
            />
          )}
          {step === "review" && (
            <ReviewStep
              draft={draft}
              update={update}
              errors={shownErrors("review")}
              items={cart.items}
              shipping={shipping}
              billing={billing}
              branch={findBranch(draft.pickupBranchId)}
              paymentMethod={paymentMethod}
              company={company}
              estimate={estimates[draft.shippingMethod]}
              approvalLimit={approvalLimit}
              total={cart.totals.total}
              placing={placing}
              placeError={placeError}
              onEdit={goTo}
              onPlace={() => void place()}
            />
          )}

          {step !== "review" && (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              {step === "delivery" ? (
                <Link to="/cart" className={buttonVariants({ variant: "ghost" })}>
                  <ArrowLeft className="flip-rtl" aria-hidden="true" />
                  {t("checkout.backToCart")}
                </Link>
              ) : (
                <Button
                  variant="ghost"
                  onClick={() => goTo("delivery")}
                  icon={<ArrowLeft className="flip-rtl" aria-hidden="true" />}
                >
                  {t("checkout.back")}
                </Button>
              )}
              <Button size="lg" onClick={() => continueFrom(step)}>
                {step === "delivery"
                  ? t("checkout.continueToPayment")
                  : t("checkout.continueToReview")}
                <ArrowRight className="flip-rtl" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>

        <aside aria-label={t("checkout.summary.title")}>
          <CheckoutSummary
            items={cart.items}
            totals={cart.totals}
            shippingMethod={draft.shippingMethod}
            taxExempt={Boolean(company?.taxExempt)}
            approvalLimit={step === "review" ? null : approvalLimit}
          />
        </aside>
      </div>

      <AddressDialog
        open={addressFor !== null}
        onClose={() => setAddressFor(null)}
        userId={user.id}
        onAdded={(address) =>
          update(
            addressFor === "billing"
              ? { billingAddressId: address.id }
              : { shippingAddressId: address.id }
          )
        }
      />
    </PageContainer>
  );
}
