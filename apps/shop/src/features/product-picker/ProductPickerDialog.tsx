import { useId, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useDebouncedValue } from "@nb/platform/hooks/useDebouncedValue";
import { Button, Dialog, Input, RemoteImg, Skeleton } from "@nb/ui";
import {
  searchProducts,
  useCatalog,
  useCategoryLabel,
  type RetailProduct,
} from "@/entities/product";

const MAX_RESULTS = 40;

/**
 * Searchable catalogue picker in a dialog: pick one product (`multiple={false}`) or several.
 * Products in `excludeIds` are shown as already added.
 */
export function ProductPickerDialog({
  open,
  onClose,
  onConfirm,
  title,
  confirmLabel,
  multiple = true,
  initialIds = [],
  excludeIds = [],
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (products: RetailProduct[]) => void;
  title: string;
  confirmLabel: string;
  multiple?: boolean;
  initialIds?: readonly number[];
  excludeIds?: readonly number[];
}) {
  const { t, formatMoney, formatNumber } = useI18n();
  const categoryLabel = useCategoryLabel();
  const { products, byId, isPending } = useCatalog();
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number[]>([...initialIds]);
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setQuery("");
      setSelected([...initialIds]);
    }
  }
  const debounced = useDebouncedValue(query, 200);
  const results = useMemo(() => {
    const term = debounced.trim();
    const found = term
      ? searchProducts(products, term)
      : [...products].sort((a, b) => b.popularity - a.popularity);
    return found.slice(0, MAX_RESULTS);
  }, [products, debounced]);

  const toggle = (id: number) =>
    setSelected((current) =>
      multiple
        ? current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id]
        : [id]
    );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="lg"
      bodyClassName="flex min-h-[50dvh] flex-col gap-3"
      footer={
        <>
          <p className="me-auto text-sm text-fg-muted" aria-live="polite">
            {t("common.selected", { count: formatNumber(selected.length) })}
          </p>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={!selected.length}
            onClick={() => onConfirm(selected.flatMap((id) => byId.get(id) ?? []))}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div role="search">
        <label htmlFor={inputId} className="sr-only">
          {t("catalog.searchLabel")}
        </label>
        <Input
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("catalog.searchPlaceholder")}
          startAdornment={<Search aria-hidden="true" />}
          autoFocus
        />
      </div>
      {isPending && !products.length ? (
        <ul className="flex flex-col gap-2" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index}>
              <Skeleton className="h-16 rounded-xl" />
            </li>
          ))}
        </ul>
      ) : results.length ? (
        <ul
          className="flex flex-col gap-1.5"
          aria-label={t("common.results", { count: results.length })}
        >
          {results.map((product) => {
            const excluded = excludeIds.includes(product.id);
            const checked = excluded || selected.includes(product.id);
            return (
              <li key={product.id}>
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition-colors",
                    checked
                      ? "border-primary/50 bg-primary-soft/50"
                      : "border-border hover:bg-surface-2",
                    excluded && "cursor-not-allowed opacity-60"
                  )}
                >
                  <input
                    type={multiple ? "checkbox" : "radio"}
                    name={multiple ? undefined : `${inputId}-pick`}
                    checked={checked}
                    disabled={excluded}
                    onChange={() => toggle(product.id)}
                    className="size-4 shrink-0"
                  />
                  <RemoteImg
                    src={product.thumbnail}
                    alt=""
                    loading="lazy"
                    className="size-12 shrink-0 rounded-lg bg-surface-2 object-contain"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">
                      {product.title}
                    </span>
                    <span className="block truncate text-xs text-fg-subtle">
                      {categoryLabel(product.category)} · {product.sku}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-medium text-fg tabular-nums">
                    {formatMoney(product.price)}
                  </span>
                  {excluded && (
                    <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
                  )}
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-fg-muted">
          {t("catalog.noSuggestions", { query: debounced.trim() })}
        </p>
      )}
    </Dialog>
  );
}
