import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { pageRange, rangeOf, totalPagesFor } from "@nb/platform/lib/pagination";
import { Select } from "./Select";

/**
 * Pagination with numbered pages (desktop) or "Page x of y" (mobile), a range summary and an
 * optional page-size picker. Pages are 1-based.
 */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions,
  className,
  label,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: readonly number[];
  className?: string;
  label?: string;
}) {
  const { t, formatNumber } = useI18n();
  const totalPages = totalPagesFor(total, pageSize);
  const range = rangeOf(page, pageSize, total);
  if (total === 0) return null;

  const pageButton =
    "inline-grid h-9 min-w-9 cursor-pointer grid-flow-col place-items-center rounded-lg px-2 text-sm font-medium tabular-nums transition-colors";

  return (
    <div
      className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-2", className)}
    >
      <p className="text-sm text-fg-muted" aria-live="polite">
        {t("pagination.range", {
          from: formatNumber(range.from),
          to: formatNumber(range.to),
          total: formatNumber(range.total),
        })}
      </p>

      <div className="flex flex-wrap items-center gap-4">
        {onPageSizeChange && pageSizeOptions && (
          <div className="flex items-center gap-2 text-sm text-fg-muted">
            <span aria-hidden="true">{t("pagination.perPage")}</span>
            <Select
              selectSize="sm"
              aria-label={t("pagination.perPage")}
              value={String(pageSize)}
              onValueChange={(size) => onPageSizeChange(Number(size))}
              className="w-20"
              options={pageSizeOptions.map((size) => ({
                value: String(size),
                label: String(size),
              }))}
            />
          </div>
        )}

        {totalPages > 1 && (
          <nav aria-label={label ?? t("pagination.label")}>
            <ul className="flex items-center gap-1">
              <li>
                <button
                  type="button"
                  className={cn(
                    pageButton,
                    "gap-1 px-2.5 text-fg-muted hover:bg-surface-2 hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
                  )}
                  disabled={page <= 1}
                  onClick={() => onPageChange(page - 1)}
                  aria-label={t("pagination.previous")}
                >
                  <ChevronLeft className="size-4 flip-rtl" aria-hidden="true" />
                  <span className="hidden sm:inline">{t("pagination.previous")}</span>
                </button>
              </li>
              {pageRange(page, totalPages).map((item, index) =>
                item === "gap" ? (
                  <li
                    key={`gap-${index}`}
                    className="hidden px-1 text-fg-subtle sm:block"
                    aria-hidden="true"
                  >
                    …
                  </li>
                ) : (
                  <li key={item} className="hidden sm:block">
                    <button
                      type="button"
                      onClick={() => onPageChange(item)}
                      aria-current={item === page ? "page" : undefined}
                      aria-label={
                        item === page
                          ? t("pagination.currentPage", { page: item })
                          : t("pagination.goToPage", { page: item })
                      }
                      className={cn(
                        pageButton,
                        item === page
                          ? "bg-primary text-primary-fg shadow-xs"
                          : "text-fg-muted hover:bg-surface-2 hover:text-fg"
                      )}
                    >
                      {formatNumber(item)}
                    </button>
                  </li>
                )
              )}
              <li className="px-2 text-sm text-fg-muted tabular-nums sm:hidden" aria-hidden="true">
                {formatNumber(page)} / {formatNumber(totalPages)}
              </li>
              <li>
                <button
                  type="button"
                  className={cn(
                    pageButton,
                    "gap-1 px-2.5 text-fg-muted hover:bg-surface-2 hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
                  )}
                  disabled={page >= totalPages}
                  onClick={() => onPageChange(page + 1)}
                  aria-label={t("pagination.next")}
                >
                  <span className="hidden sm:inline">{t("pagination.next")}</span>
                  <ChevronRight className="size-4 flip-rtl" aria-hidden="true" />
                </button>
              </li>
            </ul>
          </nav>
        )}
      </div>
    </div>
  );
}
