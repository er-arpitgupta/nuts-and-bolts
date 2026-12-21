import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Clock, CornerDownLeft, FolderOpen, Search, X } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useDebouncedValue } from "@nb/platform/hooks/useDebouncedValue";
import { FloatingPanel, Kbd, Money, RemoteImg } from "@nb/ui";
import {
  channelCategories,
  commerceConfig,
  useCommerceCatalog,
  useCommerceSession,
} from "../config";
import { categoryPath, productPath, useCategoryLabel } from "../product";
import { useSearchHistory } from "./history";
import {
  fitSuggestionLimits,
  rowsThatFit,
  SUGGESTION_LIMITS,
  type SuggestionLimits,
} from "./suggestions";

interface Option {
  id: string;
  kind: "product" | "category" | "recent" | "all";
  label: string;
  to: string;
  meta?: ReactNode;
  image?: string;
}

/**
 * Header search: a WAI-ARIA combobox with product, category and recent-search suggestions.
 * Arrow keys move through options, Enter opens one (or searches the typed text), Escape closes.
 * `limits` caps each kind of suggestion; the list is further trimmed to the rows that fit on
 * screen, so it never scrolls.
 */
export function SearchBox({
  className,
  autoFocus = false,
  onNavigate,
  inputId,
  limits,
}: {
  className?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
  inputId?: string;
  limits?: Partial<SuggestionLimits>;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const catalog = useCommerceCatalog();
  const { canSeePrices } = useCommerceSession();
  const categoryLabel = useCategoryLabel();
  const history = useSearchHistory();
  const id = useId();
  const [text, setText] = useState(params.get("q") ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [rows, setRows] = useState(Number.POSITIVE_INFINITY);
  const wrapper = useRef<HTMLDivElement>(null);
  const query = useDebouncedValue(text.trim(), 120);
  const fit = fitSuggestionLimits(
    {
      categories: limits?.categories ?? SUGGESTION_LIMITS.categories,
      products: limits?.products ?? SUGGESTION_LIMITS.products,
      recent: limits?.recent ?? SUGGESTION_LIMITS.recent,
    },
    rows
  );

  const openList = () => {
    if (wrapper.current) setRows(rowsThatFit(wrapper.current));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onResize = () => {
      if (wrapper.current) setRows(rowsThatFit(wrapper.current));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open]);

  const options = useMemo<Option[]>(() => {
    if (!query) {
      return history.terms.slice(0, fit.recent).map((term) => ({
        id: `recent-${term}`,
        kind: "recent",
        label: term,
        to: `/search?q=${encodeURIComponent(term)}`,
      }));
    }
    const lower = query.toLowerCase();
    const categories = channelCategories()
      .filter((slug) => categoryLabel(slug).toLowerCase().includes(lower) || slug.includes(lower))
      .slice(0, fit.categories)
      .map<Option>((slug) => ({
        id: `cat-${slug}`,
        kind: "category",
        label: categoryLabel(slug),
        to: categoryPath(slug),
      }));
    const products = commerceConfig()
      .search(catalog.products, query)
      .slice(0, fit.products)
      .map<Option>((product) => ({
        id: `p-${product.id}`,
        kind: "product",
        label: product.title,
        to: productPath(product),
        image: product.thumbnail,
        meta: (
          <span className="flex items-center gap-2">
            <span className="font-mono">{product.sku}</span>
            {canSeePrices && (
              <>
                <span aria-hidden="true">·</span>
                <Money value={product.price} />
              </>
            )}
          </span>
        ),
      }));
    return [
      ...categories,
      ...products,
      {
        id: "all",
        kind: "all",
        label: t("catalog.seeAllResults", { query }),
        to: `/search?q=${encodeURIComponent(query)}`,
      },
    ];
  }, [
    query,
    history.terms,
    catalog.products,
    categoryLabel,
    t,
    canSeePrices,
    fit.recent,
    fit.categories,
    fit.products,
  ]);

  const listId = `${id}-listbox`;
  const optionId = (index: number) => `${id}-option-${index}`;
  const showList = open && (options.length > 0 || Boolean(query));

  const go = (to: string, term?: string) => {
    if (term) history.add(term);
    setOpen(false);
    setActive(-1);
    onNavigate?.();
    void navigate(to);
  };

  const submit = () => {
    const option = options[active];
    if (option && active >= 0) {
      go(
        option.to,
        option.kind === "product" || option.kind === "category"
          ? undefined
          : option.kind === "recent"
            ? option.label
            : query
      );
      if (option.kind === "recent") setText(option.label);
      return;
    }
    if (text.trim()) go(`/search?q=${encodeURIComponent(text.trim())}`, text.trim());
  };

  return (
    <div
      ref={wrapper}
      className={cn("relative w-full", className)}
      onBlur={(event) => {
        if (!wrapper.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <form
        role="search"
        aria-label={t("catalog.searchLabel")}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="relative"
      >
        <Search
          className="pointer-events-none absolute start-3.5 top-1/2 size-4.5 -translate-y-1/2 text-fg-subtle"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-label={t("catalog.searchLabel")}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          enterKeyHint="search"
          autoFocus={autoFocus}
          placeholder={t("catalog.searchPlaceholder")}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            openList();
            setActive(-1);
          }}
          onFocus={openList}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              if (!open) openList();
              setActive((index) => Math.min(index + 1, options.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, -1));
            } else if (event.key === "Escape") {
              if (open) {
                event.stopPropagation();
                setOpen(false);
              } else setText("");
            }
          }}
          className="h-11 w-full rounded-xl border border-border bg-surface-2 ps-10 pe-20 text-sm text-fg shadow-xs transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-fg-subtle hover:border-border-strong focus:border-primary focus:bg-surface focus:ring-4 focus:ring-ring/15 focus:outline-none"
        />
        <div className="absolute end-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {text ? (
            <button
              type="button"
              onClick={() => {
                setText("");
                setActive(-1);
              }}
              aria-label={t("common.clearSearch")}
              className="grid size-7 cursor-pointer place-items-center rounded-md text-fg-subtle hover:bg-surface-3 hover:text-fg"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : (
            <Kbd className="hidden md:inline-flex">/</Kbd>
          )}
        </div>
      </form>

      {showList && (
        <FloatingPanel
          anchor={wrapper}
          matchWidth="exact"
          gap={8}
          className="animate-scale-in overflow-hidden rounded-xl border border-border bg-surface shadow-pop"
        >
          {!query && history.terms.length > 0 && (
            <div className="flex items-center justify-between px-3.5 pt-3 pb-1 text-xs font-medium text-fg-subtle">
              <span>{t("catalog.recentSearches")}</span>
              <button
                type="button"
                onClick={history.clear}
                className="cursor-pointer rounded hover:text-fg hover:underline"
              >
                {t("common.clear")}
              </button>
            </div>
          )}
          <ul id={listId} role="listbox" aria-label={t("catalog.suggestions")} className="p-1.5">
            {options.map((option, index) => (
              // Keyboard selection happens on the combobox input (aria-activedescendant).
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <li
                key={option.id}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (option.kind === "recent") setText(option.label);
                  go(
                    option.to,
                    option.kind === "all"
                      ? query
                      : option.kind === "recent"
                        ? option.label
                        : undefined
                  );
                }}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm",
                  index === active ? "bg-primary-soft text-primary-soft-fg" : "text-fg",
                  option.kind === "all" && "mt-1 border-t border-border font-medium text-primary"
                )}
              >
                {option.kind === "product" && option.image ? (
                  <RemoteImg
                    src={option.image}
                    alt=""
                    className="size-10 shrink-0 rounded-md bg-surface-2 object-contain"
                    loading="lazy"
                  />
                ) : (
                  <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-2 text-fg-subtle [&_svg]:size-4">
                    {option.kind === "recent" ? (
                      <Clock aria-hidden="true" />
                    ) : option.kind === "category" ? (
                      <FolderOpen aria-hidden="true" />
                    ) : (
                      <Search aria-hidden="true" />
                    )}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{option.label}</span>
                  {option.meta && (
                    <span className="block truncate text-xs text-fg-subtle">{option.meta}</span>
                  )}
                </span>
                {index === active && (
                  <CornerDownLeft
                    className="size-3.5 shrink-0 flip-rtl opacity-60"
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ul>
          {query && options.length === 1 && (
            <p className="px-4 pb-3 text-sm text-fg-muted">
              {t("catalog.noSuggestions", { query })}
            </p>
          )}
        </FloatingPanel>
      )}
    </div>
  );
}
