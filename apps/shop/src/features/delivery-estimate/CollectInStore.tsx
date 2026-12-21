import { useMemo, useState } from "react";
import { Phone, Search, Store } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useMinuteClock } from "@nb/platform/hooks/useMinuteClock";
import { Badge, Button, Dialog, Input } from "@nb/ui";
import { BRANCHES, formatBranchAddress, formatHours, searchBranches } from "@nb/commerce/location";
import type { RetailProduct } from "@/entities/product";
import { branchStock } from "./model/estimate";

/**
 * Click & collect: how many stores have the product (or the chosen variant) and a dialog listing
 * every store with its stock, today's hours and whether it is open now.
 */
export function CollectInStore({
  product,
  stock,
  variantLabel,
}: {
  product: RetailProduct;
  /** Units of the chosen variant (or of the product). */
  stock: number;
  variantLabel?: string | null;
}) {
  const { t, locale } = useI18n();
  const now = useMinuteClock();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const rows = useMemo(
    () => branchStock(product.id, stock, BRANCHES, now),
    [product.id, stock, now]
  );
  const available = rows.filter((row) => row.stock > 0).length;
  const matching = new Set(searchBranches(term).map((branch) => branch.id));
  const visible = rows.filter((row) => matching.has(row.branch.id));

  return (
    <div className="flex items-start gap-3">
      <Store className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium text-fg">{t("product.collect.title")}</p>
        <p className={cn("mt-0.5", available ? "text-fg" : "text-fg-muted")}>
          {t("product.collect.summary", { count: available })}
        </p>
        {available > 0 && (
          <p className="mt-0.5 text-xs text-fg-subtle">{t("product.collect.ready")}</p>
        )}
      </div>
      <Button variant="link" size="sm" className="shrink-0" onClick={() => setOpen(true)}>
        {t("product.collect.check")}
      </Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="lg"
        title={t("product.collect.dialogTitle")}
        description={variantLabel ? `${product.title} · ${variantLabel}` : product.title}
      >
        <Input
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder={t("product.collect.search")}
          aria-label={t("product.collect.search")}
          startAdornment={<Search aria-hidden="true" />}
          className="mb-2"
        />
        <ul className="divide-y divide-border" aria-live="polite">
          {visible.map((row) => {
            const hours = formatHours(row.hoursToday, locale);
            return (
              <li
                key={row.branch.id}
                className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-fg">{row.branch.name}</p>
                  <p className="mt-0.5 text-sm text-fg-muted">{formatBranchAddress(row.branch)}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-subtle">
                    <a
                      href={`tel:${row.branch.phone.replace(/[^\d+]/g, "")}`}
                      className="inline-flex items-center gap-1 hover:text-fg"
                    >
                      <Phone className="size-3" aria-hidden="true" />
                      <span dir="ltr">{row.branch.phone}</span>
                    </a>
                    <span>
                      {hours
                        ? t("product.collect.hoursToday", { hours })
                        : t("product.collect.closedToday")}
                    </span>
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 text-end">
                  <Badge tone={row.open ? "success" : "neutral"} dot>
                    {row.open ? t("product.collect.open") : t("product.collect.closed")}
                  </Badge>
                  <span
                    className={cn(
                      "text-sm font-medium tabular-nums",
                      row.stock > 0 ? "text-fg" : "text-fg-subtle"
                    )}
                  >
                    {t("product.collect.stock", { count: row.stock })}
                  </span>
                </div>
              </li>
            );
          })}
          {!visible.length && (
            <li className="py-6 text-center text-sm text-fg-subtle">
              {t("product.collect.noMatch")}
            </li>
          )}
        </ul>
      </Dialog>
    </div>
  );
}
