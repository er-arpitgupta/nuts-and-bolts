import { useId, useMemo, useState, type KeyboardEvent, type Ref } from "react";
import { CornerDownLeft, Search } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useDebouncedValue } from "@nb/platform/hooks/useDebouncedValue";
import { FloatingPanel, Money, controlClass, RemoteImg } from "@nb/ui";
import { findBySku, searchProducts, useCatalog, type Product } from "@/entities/product";

const MAX_OPTIONS = 8;

/**
 * Product combobox for B2B entry forms (quick order, quote requests): type a SKU or a product
 * name, move with ↑/↓, pick with Enter or a click, close with Escape. Enter on an exact SKU picks
 * it directly. The input value is controlled by the parent (`value`/`onValueChange`).
 */
export function ProductPicker({
  value,
  onValueChange,
  onSelect,
  label,
  placeholder,
  id,
  ref,
  invalid = false,
  describedBy,
  onKeyDown,
  excludeIds,
  className,
  size = "md",
}: {
  value: string;
  onValueChange: (value: string) => void;
  onSelect: (product: Product) => void;
  /** Accessible name of the input. */
  label: string;
  placeholder?: string;
  id?: string;
  ref?: Ref<HTMLInputElement>;
  invalid?: boolean;
  describedBy?: string;
  /** Called for keys the picker does not handle (e.g. Enter without a match). */
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  /** Products to leave out of the suggestions. */
  excludeIds?: ReadonlySet<number>;
  className?: string;
  size?: "sm" | "md";
}) {
  const { t } = useI18n();
  const catalog = useCatalog();
  const generated = useId();
  const inputId = id ?? `${generated}-input`;
  const listId = `${generated}-listbox`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = useDebouncedValue(value.trim(), 80);

  const options = useMemo(
    () =>
      query
        ? searchProducts(catalog.products, query)
            .filter((product) => !excludeIds?.has(product.id))
            .slice(0, MAX_OPTIONS)
        : [],
    [catalog.products, query, excludeIds]
  );
  const showList = open && Boolean(value.trim()) && Boolean(query);
  const activeIndex = active < options.length ? active : -1;
  const optionId = (index: number) => `${generated}-option-${index}`;

  const select = (product: Product) => {
    onSelect(product);
    setOpen(false);
    setActive(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive(Math.min(activeIndex + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(activeIndex - 1, -1));
    } else if (event.key === "Escape" && showList) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setActive(-1);
    } else if (event.key === "Enter") {
      const product =
        showList && activeIndex >= 0 ? options[activeIndex] : findBySku(catalog.products, value);
      if (product) {
        event.preventDefault();
        select(product);
      } else onKeyDown?.(event);
    } else onKeyDown?.(event);
  };

  return (
    <div
      className={cn("relative", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <Search
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
        aria-hidden="true"
      />
      <input
        ref={ref}
        id={inputId}
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onValueChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        className={cn(
          controlClass,
          size === "sm" ? "h-9" : "h-10",
          "ps-9 font-mono text-[0.8125rem] placeholder:font-sans"
        )}
      />
      <p className="sr-only" aria-live="polite">
        {showList ? t("quickOrder.picker.results", { count: options.length }) : ""}
      </p>
      {showList && (
        <FloatingPanel
          anchor={inputId}
          matchWidth="min"
          className="min-w-72 animate-scale-in overflow-hidden rounded-xl border border-border bg-surface shadow-pop"
        >
          <ul
            id={listId}
            role="listbox"
            aria-label={label}
            className="max-h-80 overflow-y-auto p-1.5"
          >
            {options.map((product, index) => (
              // Keyboard selection happens on the combobox input (aria-activedescendant).
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <li
                key={product.id}
                id={optionId(index)}
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(product)}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm",
                  index === activeIndex ? "bg-primary-soft text-primary-soft-fg" : "text-fg"
                )}
              >
                <RemoteImg
                  src={product.thumbnail}
                  alt=""
                  loading="lazy"
                  className="size-9 shrink-0 rounded-md bg-surface-2 object-contain"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{product.title}</span>
                  <span className="flex flex-wrap items-center gap-x-2 text-xs text-fg-subtle">
                    <span className="font-mono">{product.sku}</span>
                    <span>{t("quickOrder.picker.moq", { count: product.moq })}</span>
                  </span>
                </span>
                <Money value={product.price} className="shrink-0 text-xs font-medium" />
                {index === activeIndex && (
                  <CornerDownLeft
                    className="size-3.5 shrink-0 flip-rtl opacity-60"
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ul>
          {options.length === 0 && (
            <p className="px-4 py-3 text-sm text-fg-muted">
              {catalog.isPending
                ? t("quickOrder.picker.loading")
                : t("quickOrder.picker.noMatches", { query })}
            </p>
          )}
        </FloatingPanel>
      )}
    </div>
  );
}
