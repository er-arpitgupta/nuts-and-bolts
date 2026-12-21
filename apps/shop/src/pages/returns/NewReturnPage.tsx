import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { PackageX, RotateCcw } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { useMinuteClock } from "@nb/platform/hooks/useMinuteClock";
import {
  Alert,
  Button,
  Card,
  CardBody,
  EmptyState,
  Field,
  PageHeader,
  QuantityStepper,
  Select,
  Textarea,
  buttonVariants,
  toast,
} from "@nb/ui";
import { useCurrentCustomer } from "@/entities/customer";
import {
  RETURN_WINDOW_DAYS,
  useOrder,
  useOrdersStore,
  type ReturnReason,
  type ReturnRequest,
} from "@/entities/order";
import { ProductImage, useCatalog, useColorLabel, variantLabel } from "@/entities/product";
import { estimatedRefund, requestReturn } from "@/features/order-actions/order-actions";
import {
  canReturn,
  lineKeyOf,
  returnableQuantities,
  variantText,
} from "@/widgets/order-details/order-view";
import { ChoiceGroup, RadioCard } from "@/widgets/choice-cards/ChoiceCards";

const REASONS: ReturnReason[] = [
  "too_small",
  "too_large",
  "not_as_described",
  "damaged",
  "wrong_item",
  "changed_mind",
  "other",
];
const COMMENT_MAX = 500;

type Selection = Record<string, { quantity: number; reason: ReturnReason | "" }>;

export default function NewReturnPage() {
  const { t, formatMoney } = useI18n();
  const { orderNumber } = useParams();
  usePageMeta({ title: t("returns.new.title", { number: orderNumber ?? "" }), noIndex: true });
  const navigate = useNavigate();
  const customer = useCurrentCustomer()!;
  const order = useOrder(orderNumber);
  const returns = useOrdersStore((state) => state.returns);
  const { byId } = useCatalog();
  const colorLabel = useColorLabel();
  const now = useMinuteClock();
  const [selection, setSelection] = useState<Selection>({});
  const [comment, setComment] = useState("");
  const [resolution, setResolution] = useState<"refund" | "exchange">("refund");
  const [exchangeVariantId, setExchangeVariantId] = useState("");
  const [refundMethod, setRefundMethod] = useState<ReturnRequest["refundMethod"]>("original");
  const [dropOff, setDropOff] = useState<ReturnRequest["dropOff"]>("branch");
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);

  const available = useMemo(
    () => (order ? returnableQuantities(order, returns) : new Map<string, number>()),
    [order, returns]
  );

  if (!order || order.customerId !== customer.id || !canReturn(order, now))
    return (
      <EmptyState
        titleAs="h1"
        icon={<PackageX />}
        title={t("returns.new.notEligible")}
        description={t("returns.new.notEligibleBody", { days: RETURN_WINDOW_DAYS })}
        action={
          <Link
            to={order ? `/account/orders/${order.number}` : "/account/orders"}
            className={buttonVariants({})}
          >
            {t("returns.new.back")}
          </Link>
        }
      />
    );

  const lines = order.lines.filter(
    (line) => !line.gift && (available.get(lineKeyOf(line)) ?? 0) > 0
  );
  const chosen = lines.filter((line) => (selection[lineKeyOf(line)]?.quantity ?? 0) > 0);
  const units = chosen.reduce((sum, line) => sum + selection[lineKeyOf(line)]!.quantity, 0);
  const single = units === 1 ? chosen[0]! : null;
  const product = single ? byId.get(single.productId) : undefined;
  const exchangeOptions =
    single && product
      ? product.variants.filter((variant) => variant.id !== single.variantId && variant.stock > 0)
      : [];
  const requestLines = chosen.map((line) => ({
    productId: line.productId,
    variantId: line.variantId,
    quantity: selection[lineKeyOf(line)]!.quantity,
    reason: (selection[lineKeyOf(line)]!.reason || "other") as ReturnReason,
  }));
  const exchanging = resolution === "exchange" && exchangeOptions.length > 0;
  const refund = exchanging ? 0 : estimatedRefund(order, requestLines);

  const set = (key: string, patch: Partial<Selection[string]>) =>
    setSelection((current) => ({
      ...current,
      [key]: {
        quantity: current[key]?.quantity ?? 0,
        reason: current[key]?.reason ?? "",
        ...patch,
      },
    }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!chosen.length) return setError("returns.new.chooseItem");
    if (chosen.some((line) => !selection[lineKeyOf(line)]!.reason))
      return setError("returns.new.reasonRequired");
    if (resolution === "exchange" && exchangeOptions.length > 0 && !exchangeVariantId)
      return setError("returns.new.chooseVariant");
    setError(null);
    setBusy(true);
    window.setTimeout(() => {
      const request = requestReturn({
        orderNumber: order.number,
        customerId: customer.id,
        lines: requestLines,
        comment: comment.trim(),
        exchangeVariantId: exchanging ? exchangeVariantId : null,
        refundMethod,
        dropOff,
      });
      toast.success(t("returns.new.done", { number: request.number }));
      void navigate("/account/returns", { state: { created: request.id } });
    }, 500);
  };

  return (
    <>
      <PageHeader
        title={t("returns.new.title", { number: order.number })}
        description={t("returns.new.description", { days: RETURN_WINDOW_DAYS })}
        back={{ to: `/account/orders/${order.number}`, label: t("returns.new.back") }}
      />
      {lines.length === 0 ? (
        <Alert tone="info">{t("returns.new.allReturned")}</Alert>
      ) : (
        <form noValidate onSubmit={submit} className="flex flex-col gap-6">
          {error && <Alert tone="danger" title={t(error)} />}
          <Card>
            <CardBody>
              <h2 className="text-base font-semibold text-fg">{t("returns.new.items")}</h2>
              <ul className="mt-3 divide-y divide-border">
                {lines.map((line) => {
                  const key = lineKeyOf(line);
                  const max = available.get(key) ?? 0;
                  const current = selection[key] ?? { quantity: 0, reason: "" };
                  const variant = variantText(line, colorLabel);
                  return (
                    <li key={key} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
                      <div className="flex min-w-0 flex-1 gap-3">
                        <ProductImage
                          product={{
                            id: line.productId,
                            title: line.title,
                            thumbnail: line.thumbnail,
                          }}
                          className="w-16 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-fg">{line.title}</p>
                          {variant && <p className="text-sm text-fg-muted">{variant}</p>}
                          <p className="text-xs text-fg-subtle">
                            {formatMoney(line.unitPrice)} ·{" "}
                            {t("returns.new.returnable", { count: max })}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-end gap-3">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-xs font-medium text-fg-muted">
                            {t("returns.new.quantity")}
                          </span>
                          <QuantityStepper
                            value={current.quantity}
                            min={0}
                            max={max}
                            size="sm"
                            label={t("returns.new.quantityFor", { name: line.title })}
                            onChange={(quantity) => set(key, { quantity })}
                          />
                        </div>
                        {current.quantity > 0 && (
                          <Field label={t("returns.new.reason")} className="w-52 animate-fade-in">
                            <Select<ReturnReason | "">
                              value={current.reason}
                              onValueChange={(reason) => set(key, { reason })}
                              placeholder={t("returns.new.chooseReason")}
                              aria-label={t("returns.new.reasonFor", { name: line.title })}
                              options={REASONS.map((reason) => ({
                                value: reason,
                                label: t(`returns.reason.${reason}`),
                              }))}
                            />
                          </Field>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex flex-col gap-5">
              <ChoiceGroup legend={t("returns.new.resolution")} className="sm:grid-cols-2">
                <RadioCard
                  name="resolution"
                  value="refund"
                  checked={resolution === "refund"}
                  onChange={() => setResolution("refund")}
                >
                  <span className="font-medium text-fg">{t("returns.new.refund")}</span>
                </RadioCard>
                <RadioCard
                  name="resolution"
                  value="exchange"
                  checked={resolution === "exchange"}
                  onChange={() => setResolution("exchange")}
                >
                  <span className="font-medium text-fg">{t("returns.new.exchange")}</span>
                  {!single && (
                    <span className="block text-xs text-fg-muted">
                      {t("returns.new.exchangeOne")}
                    </span>
                  )}
                </RadioCard>
              </ChoiceGroup>
              {resolution === "exchange" &&
                (single && exchangeOptions.length > 0 ? (
                  <Field
                    label={t("returns.new.exchangeFor")}
                    className="max-w-xs animate-fade-in"
                    required
                  >
                    <Select
                      value={exchangeVariantId}
                      onValueChange={setExchangeVariantId}
                      placeholder={t("returns.new.chooseVariant")}
                      options={exchangeOptions.map((variant) => ({
                        value: variant.id,
                        label: variantLabel(variant, colorLabel) ?? variant.sku,
                      }))}
                    />
                  </Field>
                ) : (
                  single && <p className="text-sm text-fg-muted">{t("returns.new.exchangeNone")}</p>
                ))}
              {!exchanging && (
                <ChoiceGroup legend={t("returns.new.refundTo")} className="sm:grid-cols-2">
                  {(["original", "store_credit"] as const).map((method) => (
                    <RadioCard
                      key={method}
                      name="refund-method"
                      value={method}
                      checked={refundMethod === method}
                      onChange={() => setRefundMethod(method)}
                    >
                      <span className="font-medium text-fg">
                        {t(`returns.refundMethod.${method}`)}
                      </span>
                      <span className="block text-xs text-fg-muted">
                        {method === "original"
                          ? t("returns.new.originalHint")
                          : t("returns.new.storeCreditHint")}
                      </span>
                    </RadioCard>
                  ))}
                </ChoiceGroup>
              )}
              <ChoiceGroup legend={t("returns.new.dropOff")} className="sm:grid-cols-2">
                {(["branch", "courier"] as const).map((option) => (
                  <RadioCard
                    key={option}
                    name="drop-off"
                    value={option}
                    checked={dropOff === option}
                    onChange={() => setDropOff(option)}
                  >
                    <span className="font-medium text-fg">{t(`returns.dropOff.${option}`)}</span>
                    <span className="block text-xs text-fg-muted">
                      {option === "branch"
                        ? t("returns.new.branchHint")
                        : t("returns.new.courierHint")}
                    </span>
                  </RadioCard>
                ))}
              </ChoiceGroup>
              <Field
                label={t("returns.new.comment")}
                hint={t("returns.new.commentHint", { count: COMMENT_MAX })}
              >
                <Textarea
                  value={comment}
                  rows={3}
                  maxLength={COMMENT_MAX}
                  onChange={(event) => setComment(event.target.value)}
                />
              </Field>
            </CardBody>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-4">
            {!exchanging && units > 0 && (
              <div aria-live="polite">
                <p className="font-semibold text-fg">
                  {t("returns.new.estimate", { amount: formatMoney(refund) })}
                </p>
                <p className="text-xs text-fg-muted">{t("returns.new.estimateHint")}</p>
              </div>
            )}
            <Button
              type="submit"
              size="lg"
              loading={busy}
              icon={<RotateCcw aria-hidden="true" />}
              className="ms-auto"
            >
              {busy ? t("returns.new.submitting") : t("returns.new.submit")}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
