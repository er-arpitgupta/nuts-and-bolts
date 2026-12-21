import { useMemo, useState } from "react";
import { MapPin, Phone, Search } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useMinuteClock } from "@nb/platform/hooks/useMinuteClock";
import { Badge, Button, Dialog, Input } from "@nb/ui";
import { BRANCHES, formatBranchAddress, searchBranches } from "@nb/commerce/location";
import type { Product } from "@/entities/product";
import { useCurrentUser } from "@/entities/user";
import { branchAvailability, type BranchStock } from "../model/product";

function OpenBadge({ row }: { row: BranchStock }) {
  const { t } = useI18n();
  return (
    <Badge tone={row.open ? "success" : "neutral"} dot>
      {row.open ? t("product.branch.open") : t("product.branch.closed")}
    </Badge>
  );
}

/** Stock at the buyer's branch (or a summary) with a dialog listing every branch. */
export function BranchAvailability({ product }: { product: Product }) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const now = useMinuteClock();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const preferredId = user?.preferredBranchId ?? null;
  const rows = useMemo(
    () => branchAvailability(product, BRANCHES, now, preferredId),
    [product, now, preferredId]
  );
  const preferred = rows.find((row) => row.branch.id === preferredId) ?? null;
  const inStock = rows.filter((row) => row.stock > 0).length;
  const matching = new Set(searchBranches(term).map((branch) => branch.id));
  const visible = rows.filter((row) => matching.has(row.branch.id));

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-soft-fg">
          <MapPin className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-fg">{t("product.branch.title")}</h2>
          {preferred ? (
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted">
              <span className="font-medium text-fg">
                {t("product.branch.yourBranch", { name: preferred.branch.name })}
              </span>
              <span
                className={cn(
                  "tabular-nums",
                  preferred.stock > 0 ? "text-success" : "text-fg-subtle"
                )}
              >
                {t("product.branch.stock", { count: preferred.stock })}
              </span>
              <OpenBadge row={preferred} />
            </div>
          ) : (
            <p className="mt-1 text-sm text-fg-muted">
              {t("product.branch.summary", { count: inStock })}
            </p>
          )}
        </div>
        <Button variant="link" size="sm" className="shrink-0" onClick={() => setOpen(true)}>
          {preferred ? t("product.branch.checkOthers") : t("product.branch.check")}
        </Button>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("product.branch.dialogTitle")}
        description={product.title}
        size="lg"
      >
        <Input
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder={t("product.branch.search")}
          aria-label={t("product.branch.search")}
          startAdornment={<Search aria-hidden="true" />}
          className="mb-2"
        />
        <ul className="divide-y divide-border" aria-live="polite">
          {visible.map((row) => (
            <li
              key={row.branch.id}
              className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3"
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-medium text-fg">
                  {row.branch.name}
                  {row.branch.id === preferredId && (
                    <Badge tone="primary">{t("product.branch.preferred")}</Badge>
                  )}
                </p>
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
                    {row.hoursToday
                      ? t("product.branch.hoursToday", { hours: row.hoursToday.replace("-", "–") })
                      : t("product.branch.closedToday")}
                  </span>
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 text-end">
                <OpenBadge row={row} />
                <span
                  className={cn(
                    "text-sm font-medium tabular-nums",
                    row.stock > 0 ? "text-fg" : "text-fg-subtle"
                  )}
                >
                  {t("product.branch.stock", { count: row.stock })}
                </span>
              </div>
            </li>
          ))}
          {!visible.length && (
            <li className="py-6 text-center text-sm text-fg-subtle">
              {t("product.branch.noMatch")}
            </li>
          )}
        </ul>
      </Dialog>
    </div>
  );
}
