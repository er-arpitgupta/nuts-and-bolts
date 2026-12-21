import type { ReactNode } from "react";
import { Link } from "react-router";
import { Pencil } from "lucide-react";
import { Trans, useI18n, type MessageKey } from "@nb/platform/i18n";
import { Alert, Badge, Button, Checkbox, DescriptionList, Money, buttonVariants } from "@nb/ui";
import type { CartItem } from "@/entities/cart";
import { formatBranchAddress, type Branch } from "@nb/commerce/location";
import type { PaymentMethod } from "@/entities/order";
import { ProductImage } from "@/entities/product";
import { AddressBlock, type Address, type Company } from "@/entities/user";
import type { CheckoutDraft, CheckoutStep, DraftErrors } from "../model/steps";
import { StepSection } from "./RadioCard";

function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  const { t } = useI18n();
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      aria-label={label}
      icon={<Pencil aria-hidden="true" />}
    >
      {t("checkout.review.edit")}
    </Button>
  );
}

export function ReviewStep({
  draft,
  update,
  errors,
  items,
  shipping,
  billing,
  branch,
  paymentMethod,
  company,
  estimate,
  approvalLimit,
  total,
  placing,
  placeError,
  onEdit,
  onPlace,
}: {
  draft: CheckoutDraft;
  update: (patch: Partial<CheckoutDraft>) => void;
  errors: DraftErrors;
  items: readonly CartItem[];
  shipping: Address | null;
  billing: Address | null;
  branch: Branch | null;
  paymentMethod: PaymentMethod;
  company: Company | null;
  estimate: Date;
  approvalLimit: number | null;
  total: number;
  placing: boolean;
  placeError: MessageKey | null;
  onEdit: (step: CheckoutStep) => void;
  onPlace: () => void;
}) {
  const { t, formatDate, formatMoney } = useI18n();
  const pickup = draft.shippingMethod === "pickup";

  const delivery: Array<{ term: ReactNode; details: ReactNode }> = [
    {
      term: t("checkout.review.method"),
      details: t(`checkout.shippingMethod.${draft.shippingMethod}`),
    },
    pickup
      ? {
          term: t("checkout.review.pickupAt"),
          details: branch && (
            <>
              <span className="block">{branch.name}</span>
              <span className="block font-normal text-fg-muted">{formatBranchAddress(branch)}</span>
            </>
          ),
        }
      : { term: t("checkout.review.shipTo"), details: <AddressBlock address={shipping} /> },
    { term: t("checkout.review.estimate"), details: formatDate(estimate, "long") },
    ...(draft.requestedDate
      ? [
          {
            term: t("checkout.review.requested"),
            details: formatDate(`${draft.requestedDate}T00:00:00`, "long"),
          },
        ]
      : []),
  ];

  const payment: Array<{ term: ReactNode; details: ReactNode }> = [
    {
      term: t("checkout.review.method"),
      details:
        paymentMethod === "account" && company ? (
          <span className="inline-flex flex-wrap items-center gap-2">
            {t("checkout.paymentMethod.account")}
            <Badge tone="info">{t(`invoices.terms.${company.paymentTerms}`)}</Badge>
          </span>
        ) : (
          t("checkout.paymentMethod.card")
        ),
    },
    {
      term: t("checkout.review.po"),
      details: draft.poNumber.trim() ? (
        <span className="font-mono">{draft.poNumber.trim()}</span>
      ) : (
        t("common.na")
      ),
    },
    { term: t("checkout.review.billTo"), details: <AddressBlock address={billing} /> },
    ...(draft.notes.trim()
      ? [
          {
            term: t("checkout.review.notes"),
            details: <span className="font-normal whitespace-pre-line">{draft.notes.trim()}</span>,
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      {approvalLimit !== null && (
        <Alert tone="warning" title={t("checkout.approval.title")}>
          {t("checkout.approval.body", { limit: formatMoney(approvalLimit) })}
        </Alert>
      )}

      <StepSection
        title={t("checkout.review.delivery")}
        id="review-delivery"
        action={
          <EditButton
            label={t("checkout.review.editDelivery")}
            onClick={() => onEdit("delivery")}
          />
        }
      >
        <DescriptionList items={delivery} columns={2} />
      </StepSection>

      <StepSection
        title={t("checkout.review.payment")}
        id="review-payment"
        action={
          <EditButton label={t("checkout.review.editPayment")} onClick={() => onEdit("payment")} />
        }
      >
        <DescriptionList items={payment} columns={2} />
      </StepSection>

      <StepSection
        title={t("checkout.review.items")}
        id="review-items"
        action={
          <Link
            to="/cart"
            aria-label={t("checkout.review.editItems")}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <Pencil aria-hidden="true" />
            {t("checkout.review.edit")}
          </Link>
        }
      >
        <ul className="-my-3 divide-y divide-border">
          {items.map((item) => (
            <li key={item.product.id} className="flex items-center gap-3 py-3">
              <ProductImage product={item.product} className="size-14 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-medium text-fg">{item.product.title}</p>
                <p className="text-xs text-fg-subtle">
                  <span className="font-mono">{item.product.sku}</span>
                </p>
                <p className="mt-0.5 text-xs text-fg-muted tabular-nums">
                  {t("checkout.review.lineDetail", {
                    quantity: item.quantity,
                    price: formatMoney(item.unitPrice),
                  })}
                </p>
                {item.quote && (
                  <Badge tone="primary" className="mt-1">
                    {t("cart.quoted", { quote: item.quote.quoteNumber })}
                  </Badge>
                )}
              </div>
              <Money value={item.lineTotal} className="shrink-0 text-sm font-semibold" />
            </li>
          ))}
        </ul>
      </StepSection>

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div
          data-invalid={errors.acceptTerms ? "true" : undefined}
          tabIndex={-1}
          className="focus-visible:outline-none"
        >
          <Checkbox
            checked={draft.acceptTerms}
            onChange={(event) => update({ acceptTerms: event.target.checked })}
            aria-invalid={errors.acceptTerms ? true : undefined}
            aria-describedby={errors.acceptTerms ? "terms-error" : undefined}
            label={
              <Trans
                k="checkout.review.terms"
                tags={{
                  terms: (children) => (
                    <Link
                      to="/help"
                      className="font-medium text-primary underline-offset-2 hover:underline"
                    >
                      {children}
                    </Link>
                  ),
                }}
              />
            }
          />
          {errors.acceptTerms && (
            <p
              id="terms-error"
              role="alert"
              className="ms-6.5 mt-1.5 animate-fade-in text-sm font-medium text-danger"
            >
              {t(errors.acceptTerms)}
            </p>
          )}
        </div>
        {placeError && (
          <Alert tone="danger" title={t("checkout.review.failed")}>
            {t(placeError)}
          </Alert>
        )}
        <Button
          size="lg"
          className="w-full sm:ms-auto sm:w-auto sm:min-w-64"
          loading={placing}
          onClick={onPlace}
        >
          {placing ? (
            t("checkout.review.placing")
          ) : (
            <>
              {t("checkout.review.placeOrder")}
              <span aria-hidden="true">·</span>
              <Money value={total} />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
