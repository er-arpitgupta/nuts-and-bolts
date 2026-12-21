import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Clock, FileText, Send } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { fromCents, toCents } from "@nb/platform/lib/money";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Money,
  PageHeader,
  Skeleton,
  Textarea,
  buttonVariants,
  toast,
} from "@nb/ui";
import { useCart } from "@/entities/cart";
import { normalizeQuantity, unitPriceFor, useCatalog, type Product } from "@/entities/product";
import { QUOTE_VALIDITY_DAYS, requestQuote } from "@/entities/quote";
import { useCurrentUser } from "@/entities/user";
import { ProductPicker } from "@/features/product-picker/ProductPicker";
import {
  decodeItems,
  draftLines,
  parsePrice,
  validateDraft,
  type DraftErrors,
  type DraftLine,
} from "./model/quotes";
import { QuoteDraftLines } from "./ui/QuoteDraftLines";

const NOTE_MAX = 1000;

export default function NewQuotePage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const catalog = useCatalog();
  const cart = useCart();
  usePageMeta({ title: t("quotes.newTitle"), noIndex: true });

  const header = (
    <PageHeader
      title={t("quotes.newTitle")}
      description={t("quotes.newDescription")}
      back={{ to: "/account/quotes", label: t("quotes.backToQuotes") }}
    />
  );

  if (catalog.isError) {
    return (
      <>
        {header}
        <ErrorState onRetry={() => void catalog.refetch()} />
      </>
    );
  }
  if (catalog.isPending) {
    return (
      <>
        {header}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]" aria-busy="true">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </>
    );
  }

  const fromCart = params.get("from") === "cart";
  const productId = Number(params.get("product"));
  const items = fromCart
    ? cart.items
        .filter((item) => !item.quote)
        .map((item) => ({ productId: item.product.id, quantity: item.quantity }))
    : productId
      ? [{ productId, quantity: Number(params.get("qty")) || 1 }]
      : decodeItems(params.get("items"));

  return (
    <>
      {header}
      {/* Remount when the prefill source changes (e.g. a second "Request a quote" click). */}
      <NewQuoteForm
        key={params.toString()}
        initialLines={draftLines(items, catalog.byId)}
        fromCart={fromCart && items.length > 0}
      />
    </>
  );
}

function NewQuoteForm({
  initialLines,
  fromCart,
}: {
  initialLines: DraftLine[];
  fromCart: boolean;
}) {
  const { t, formatMoney } = useI18n();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const [lines, setLines] = useState(initialLines);
  const [search, setSearch] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<DraftErrors>({});
  const [failure, setFailure] = useState<MessageKey | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const addedIds = useMemo(() => new Set(lines.map((line) => line.product.id)), [lines]);

  const update = (productId: number, patch: Partial<DraftLine>) =>
    setLines((current) =>
      current.map((line) => (line.product.id === productId ? { ...line, ...patch } : line))
    );

  const addProduct = (product: Product) => {
    setLines((current) => [
      ...current,
      { product, quantity: normalizeQuantity(product, product.moq) ?? product.moq, target: "" },
    ]);
    setSearch("");
    setFailure(null);
  };

  const listTotal = fromCents(
    lines.reduce(
      (total, line) => total + toCents(unitPriceFor(line.product, line.quantity)) * line.quantity,
      0
    )
  );
  const targets = lines.map((line) => parsePrice(line.target));
  const targetTotal = targets.some((price) => price !== null)
    ? fromCents(
        lines.reduce(
          (total, line, index) =>
            total +
            toCents(targets[index] ?? unitPriceFor(line.product, line.quantity)) * line.quantity,
          0
        )
      )
    : null;
  const units = lines.reduce((total, line) => total + line.quantity, 0);

  const submit = async () => {
    if (!user) return;
    const result = validateDraft(lines);
    setErrors(result.errors);
    if (result.empty) {
      setFailure("quotes.errors.empty");
      return;
    }
    if (Object.keys(result.errors).length) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[data-invalid="true"]')?.focus()
      );
      return;
    }
    setSubmitting(true);
    setFailure(null);
    const response = await requestQuote(
      user,
      lines.map((line) => ({
        product: line.product,
        quantity: line.quantity,
        targetUnitPrice: parsePrice(line.target),
      })),
      note
    );
    if (!response.ok) {
      setSubmitting(false);
      setFailure(response.error);
      return;
    }
    toast.success(t("quotes.form.submitted", { number: response.quote.number }), {
      description: t("quotes.form.submittedBody"),
    });
    void navigate(`/account/quotes/${response.quote.id}`, { replace: true });
  };

  return (
    <form
      noValidate
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="flex min-w-0 flex-col gap-5">
        {fromCart && <Alert tone="info">{t("quotes.form.fromCart")}</Alert>}
        <Card>
          <CardHeader
            title={t("quotes.form.products")}
            description={t("cart.lineCount", { count: lines.length })}
          />
          <CardBody className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="quote-add-product" className="text-sm font-medium text-fg">
                {t("quotes.form.addProduct")}
              </label>
              <ProductPicker
                id="quote-add-product"
                value={search}
                onValueChange={setSearch}
                onSelect={addProduct}
                excludeIds={addedIds}
                label={t("quotes.form.addProduct")}
                placeholder={t("quotes.form.addProductPlaceholder")}
                onKeyDown={(event) => {
                  // Enter without a matching product must not submit the request.
                  if (event.key === "Enter") event.preventDefault();
                }}
              />
            </div>
            {lines.length ? (
              <QuoteDraftLines
                lines={lines}
                errors={errors}
                onQuantity={(productId, quantity) => update(productId, { quantity })}
                onTarget={(productId, target) => {
                  update(productId, { target });
                  if (errors[productId]) setErrors(({ [productId]: _removed, ...rest }) => rest);
                }}
                onRemove={(productId) =>
                  setLines((current) => current.filter((line) => line.product.id !== productId))
                }
              />
            ) : (
              <EmptyState compact icon={<FileText />} title={t("quotes.form.emptyLines")} />
            )}
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <Field label={t("quotes.form.note")} hint={t("quotes.form.noteHint")}>
              <Textarea
                value={note}
                maxLength={NOTE_MAX}
                rows={4}
                onChange={(event) => setNote(event.target.value)}
              />
            </Field>
          </CardBody>
        </Card>
      </div>

      <aside className="lg:sticky lg:top-40" aria-label={t("quotes.form.summary")}>
        <Card>
          <CardHeader title={t("quotes.form.summary")} />
          <CardBody className="flex flex-col gap-4">
            <dl className="flex flex-col gap-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-fg-muted">{t("quotes.col.lines")}</dt>
                <dd className="font-medium text-fg tabular-nums">
                  {t("cart.lineCount", { count: lines.length })}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-fg-muted">{t("common.quantity")}</dt>
                <dd className="font-medium text-fg tabular-nums">
                  {t("common.units", { count: units })}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-fg-muted">{t("quotes.form.listTotal")}</dt>
                <dd className="font-medium text-fg">
                  <Money value={listTotal} />
                </dd>
              </div>
              {targetTotal !== null && (
                <div className="flex justify-between gap-4 border-t border-border pt-2.5">
                  <dt className="font-medium text-fg">{t("quotes.form.targetTotal")}</dt>
                  <dd className="font-semibold text-primary">{formatMoney(targetTotal)}</dd>
                </div>
              )}
            </dl>
            {failure && (
              <Alert tone="danger" title={t("quotes.form.failed")}>
                {t(failure)}
              </Alert>
            )}
            <Button
              type="submit"
              size="lg"
              className="w-full"
              loading={submitting}
              icon={<Send aria-hidden="true" />}
            >
              {t("quotes.form.submit")}
            </Button>
            <Link
              to="/account/quotes"
              className={buttonVariants({ variant: "ghost", className: "w-full" })}
            >
              {t("common.cancel")}
            </Link>
            <p className="flex items-start gap-2 text-xs text-fg-subtle">
              <Clock className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              {t("quotes.form.responseTime", { days: QUOTE_VALIDITY_DAYS })}
            </p>
          </CardBody>
        </Card>
      </aside>
    </form>
  );
}
