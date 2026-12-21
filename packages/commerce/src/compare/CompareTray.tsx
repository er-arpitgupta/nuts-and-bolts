import { Link, useLocation } from "react-router";
import { GitCompareArrows, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, buttonVariants, RemoteImg } from "@nb/ui";
import { useCommerceCatalog } from "../config";
import { COMPARE_LIMIT, useProductActivity } from "../product";

/** Floating bar with the products picked for comparison (hidden on the compare page itself). */
export function CompareTray() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const ids = useProductActivity((state) => state.compare);
  const remove = useProductActivity((state) => state.removeFromCompare);
  const clear = useProductActivity((state) => state.clearCompare);
  const { byId } = useCommerceCatalog();
  if (!ids.length || pathname.startsWith("/compare")) return null;
  const products = ids.map((id) => byId.get(id)).filter((product) => product !== undefined);

  return (
    <aside
      aria-label={t("compare.title")}
      className="fixed inset-x-3 bottom-20 z-30 mx-auto flex max-w-2xl animate-fade-up items-center gap-3 rounded-2xl border border-border bg-surface/95 p-2.5 shadow-pop backdrop-blur-xl md:bottom-6 print:hidden"
    >
      <span className="ms-1 hidden size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg sm:grid">
        <GitCompareArrows className="size-4" aria-hidden="true" />
      </span>
      <ul className="flex min-w-0 flex-1 gap-2">
        {products.map((product) => (
          <li key={product.id} className="group relative">
            <RemoteImg
              src={product.thumbnail}
              alt={product.title}
              className="size-11 rounded-lg border border-border bg-surface-2 object-contain"
            />
            <button
              type="button"
              onClick={() => remove(product.id)}
              aria-label={`${t("product.compareRemove")}: ${product.title}`}
              className="absolute -end-1.5 -top-1.5 grid size-5 cursor-pointer place-items-center rounded-full bg-fg text-bg opacity-90 shadow-card hover:opacity-100"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </li>
        ))}
        {Array.from({ length: Math.max(COMPARE_LIMIT - products.length, 0) }, (_, index) => (
          <li
            key={`empty-${index}`}
            className="hidden size-11 rounded-lg border border-dashed border-border-strong sm:block"
            aria-hidden="true"
          />
        ))}
      </ul>
      <Button variant="ghost" size="sm" onClick={clear}>
        {t("common.clear")}
      </Button>
      <Link to="/compare" className={buttonVariants({ size: "sm" })}>
        {t("nav.compare")} ({products.length})
      </Link>
    </aside>
  );
}
