import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useIsDesktop } from "@nb/platform/hooks/useMediaQuery";
import { Skeleton } from "./Display";

export interface Column<T> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Must match a key of the list's `sorters`. */
  sortable?: boolean;
  align?: "start" | "end" | "center";
  className?: string;
  /** Hidden in the mobile card layout. */
  hideOnMobile?: boolean;
}

/**
 * Accessible data table with sortable headers (`aria-sort`). On small screens each row becomes a
 * card with "label: value" pairs; the first column is the card title. `rowHref` makes the whole row
 * open a detail page (the first cell holds the real link for keyboard and screen-reader users).
 */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  sort,
  onSort,
  loading = false,
  empty,
  caption,
  rowHref,
  selection,
  className,
}: {
  columns: Array<Column<T>>;
  rows: readonly T[];
  getRowId: (row: T) => string;
  sort?: { id: string; dir: "asc" | "desc" };
  onSort?: (id: string) => void;
  loading?: boolean;
  empty?: ReactNode;
  caption: string;
  rowHref?: (row: T) => string;
  selection?: { selected: Set<string>; onChange: (selected: Set<string>) => void };
  className?: string;
}) {
  const { t } = useI18n();
  const desktop = useIsDesktop();
  const navigate = useNavigate();

  if (!loading && rows.length === 0 && empty) return <>{empty}</>;

  const allSelected =
    Boolean(selection) &&
    rows.length > 0 &&
    rows.every((row) => selection!.selected.has(getRowId(row)));
  const toggleRow = (id: string) => {
    if (!selection) return;
    const next = new Set(selection.selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    selection.onChange(next);
  };
  const toggleAll = () => {
    if (!selection) return;
    selection.onChange(allSelected ? new Set() : new Set(rows.map(getRowId)));
  };

  if (!desktop) {
    const [titleColumn, ...rest] = columns;
    return (
      <ul className={cn("flex flex-col gap-3", className)} aria-label={caption}>
        {loading
          ? Array.from({ length: 4 }, (_, index) => (
              <li key={index}>
                <Skeleton className="h-32 rounded-2xl" />
              </li>
            ))
          : rows.map((row) => {
              const id = getRowId(row);
              return (
                <li
                  key={id}
                  className="animate-fade-in rounded-2xl border border-border bg-surface p-4 shadow-card"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 font-medium text-fg">
                      {titleColumn?.cell(row)}
                    </div>
                    {selection && (
                      <input
                        type="checkbox"
                        aria-label={t("table.selectRow")}
                        checked={selection.selected.has(id)}
                        onChange={() => toggleRow(id)}
                        className="mt-1 size-4"
                      />
                    )}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    {rest
                      .filter((column) => !column.hideOnMobile)
                      .map((column) => (
                        <div
                          key={column.id}
                          className={cn("min-w-0", column.id === "actions" && "col-span-2")}
                        >
                          {column.id !== "actions" && (
                            <dt className="text-xs text-fg-subtle">{column.header}</dt>
                          )}
                          <dd className="mt-0.5 min-w-0 text-fg">{column.cell(row)}</dd>
                        </div>
                      ))}
                  </dl>
                </li>
              );
            })}
      </ul>
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface shadow-card",
        className
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-surface-2/70 text-xs font-medium tracking-wide text-fg-muted uppercase">
            <tr>
              {selection && (
                <th scope="col" className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label={t("table.selectAll")}
                    checked={allSelected}
                    onChange={toggleAll}
                    className="size-4"
                  />
                </th>
              )}
              {columns.map((column) => {
                const active = sort?.id === column.id;
                const ariaSort = active
                  ? sort!.dir === "asc"
                    ? "ascending"
                    : "descending"
                  : column.sortable
                    ? "none"
                    : undefined;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cn(
                      "px-4 py-3 font-medium whitespace-nowrap",
                      column.align === "end"
                        ? "text-end"
                        : column.align === "center"
                          ? "text-center"
                          : "text-start",
                      column.className
                    )}
                  >
                    {column.sortable && onSort ? (
                      <button
                        type="button"
                        onClick={() => onSort(column.id)}
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1 rounded uppercase hover:text-fg",
                          active && "text-fg",
                          column.align === "end" && "flex-row-reverse"
                        )}
                      >
                        {column.header}
                        {active ? (
                          sort!.dir === "asc" ? (
                            <ArrowUp className="size-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="size-3.5" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-40" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
              {rowHref && <th scope="col" className="w-8" aria-hidden="true" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading
              ? Array.from({ length: 5 }, (_, index) => (
                  <tr key={index}>
                    {columns.map((column) => (
                      <td key={column.id} className="px-4 py-3.5">
                        <Skeleton className="h-4 w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => {
                  const id = getRowId(row);
                  const href = rowHref?.(row);
                  return (
                    <tr
                      key={id}
                      className={cn(
                        "animate-fade-in transition-colors hover:bg-surface-2/60",
                        href && "cursor-pointer",
                        selection?.selected.has(id) && "bg-primary-soft/40"
                      )}
                      onClick={(event) => {
                        if (!href) return;
                        const target = event.target as HTMLElement;
                        if (target.closest("a,button,input,select,textarea,label")) return;
                        if (window.getSelection()?.toString()) return;
                        void navigate(href);
                      }}
                    >
                      {selection && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={t("table.selectRow")}
                            checked={selection.selected.has(id)}
                            onChange={() => toggleRow(id)}
                            className="size-4"
                          />
                        </td>
                      )}
                      {columns.map((column) => (
                        <td
                          key={column.id}
                          className={cn(
                            "px-4 py-3 align-middle text-fg",
                            column.align === "end"
                              ? "text-end"
                              : column.align === "center"
                                ? "text-center"
                                : "text-start",
                            column.className
                          )}
                        >
                          {column.cell(row)}
                        </td>
                      ))}
                      {href && (
                        <td className="pe-3 text-fg-subtle" aria-hidden="true">
                          <ChevronRight className="size-4 flip-rtl" />
                        </td>
                      )}
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
