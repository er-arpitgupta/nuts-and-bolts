import { useId, useMemo, useRef, useState } from "react";
import { PackagePlus, Search } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button, FloatingPanel, Img, Input, QuantityStepper } from "@nb/ui";
import { MAX_LINE_QTY, normalizeQuantity, searchProducts, type Product } from "@/entities/product";

const MAX_RESULTS = 8;

/** Search the catalogue by title or SKU (WAI-ARIA combobox) and add the product with a quantity. */
export function AddProductCombobox({
  products,
  loading,
  onAdd,
}: {
  products: readonly Product[];
  loading: boolean;
  onAdd: (product: Product, quantity: number) => void;
}) {
  const { t, formatMoney } = useI18n();
  const id = useId();
  const inputId = `${id}-input`;
  const listboxId = `${id}-listbox`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);

  const results = useMemo(
    () => (query.trim() && !selected ? searchProducts(products, query).slice(0, MAX_RESULTS) : []),
    [products, query, selected]
  );
  const expanded = open && query.trim().length > 0 && !selected;
  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  const choose = (product: Product) => {
    setSelected(product);
    setQuantity(product.moq);
    setQuery(product.title);
    setOpen(false);
  };

  const add = () => {
    if (!selected) return;
    onAdd(selected, quantity);
    setSelected(null);
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <label htmlFor={inputId} className="flex items-center gap-2 text-sm font-semibold text-fg">
        <PackagePlus className="size-4 text-primary" aria-hidden="true" />
        {t("lists.addProduct.title")}
      </label>
      <div className="flex flex-col gap-3 md:flex-row md:items-start">
        <div className="relative min-w-0 flex-1">
          <Input
            ref={inputRef}
            id={inputId}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={expanded}
            aria-controls={listboxId}
            aria-activedescendant={
              expanded && results[activeIndex]
                ? `${listboxId}-${results[activeIndex].id}`
                : undefined
            }
            aria-describedby={`${id}-hint`}
            autoComplete="off"
            disabled={loading}
            placeholder={loading ? t("common.loading") : t("lists.addProduct.placeholder")}
            value={query}
            startAdornment={<Search aria-hidden="true" />}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(null);
              setActive(0);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                setOpen(true);
                if (!results.length) return;
                const step = event.key === "ArrowDown" ? 1 : -1;
                setActive((activeIndex + step + results.length) % results.length);
              } else if (event.key === "Enter") {
                event.preventDefault();
                if (expanded && results[activeIndex]) choose(results[activeIndex]);
                else if (selected) add();
              } else if (event.key === "Escape" && expanded) {
                event.preventDefault();
                setOpen(false);
              }
            }}
          />
          <p id={`${id}-hint`} className="sr-only">
            {t("lists.addProduct.hint")}
          </p>
          <div className="sr-only" aria-live="polite">
            {expanded && t("lists.addProduct.results", { count: results.length })}
          </div>
          {expanded && (
            <FloatingPanel anchor={inputId} matchWidth="exact">
              <ul
                id={listboxId}
                role="listbox"
                aria-label={t("lists.addProduct.title")}
                className="max-h-80 animate-scale-in overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-pop"
              >
                {results.length === 0 ? (
                  <li role="presentation" className="px-3 py-6 text-center text-sm text-fg-muted">
                    {t("lists.addProduct.noResults", { query: query.trim() })}
                  </li>
                ) : (
                  results.map((product, index) => (
                    // Keyboard selection happens in the combobox input (aria-activedescendant).
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                    <li
                      key={product.id}
                      id={`${listboxId}-${product.id}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => choose(product)}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm",
                        index === activeIndex ? "bg-primary-soft/70" : "hover:bg-surface-2"
                      )}
                    >
                      <Img src={product.thumbnail} alt="" className="size-10 shrink-0 rounded-lg" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-fg">{product.title}</span>
                        <span className="block truncate text-xs text-fg-subtle">
                          {product.sku} · {t("product.moq", { count: product.moq })}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-medium text-fg-muted tabular-nums">
                        {formatMoney(product.price)}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </FloatingPanel>
          )}
        </div>
        <div className="flex items-center gap-3">
          <QuantityStepper
            value={quantity}
            onChange={setQuantity}
            min={selected?.moq ?? 1}
            step={selected?.packSize ?? 1}
            max={MAX_LINE_QTY}
            normalize={selected ? (raw) => normalizeQuantity(selected, raw) : undefined}
            disabled={!selected}
            label={
              selected ? t("common.quantityFor", { name: selected.title }) : t("common.quantity")
            }
          />
          <Button onClick={add} disabled={!selected} className="flex-1 md:flex-none">
            {t("lists.addProduct.submit")}
          </Button>
        </div>
      </div>
      {selected && (
        <p className="flex animate-fade-in flex-wrap gap-x-3 text-xs text-fg-subtle">
          <span>{t("product.moqLong", { count: selected.moq })}</span>
          {selected.packSize > 1 && (
            <span>{t("product.packSize", { count: selected.packSize })}</span>
          )}
        </p>
      )}
    </div>
  );
}
