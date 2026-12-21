import { GitCompareArrows } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { toast } from "@nb/ui";
import { COMPARE_LIMIT, useProductActivity, type BaseProduct } from "../product";

/** Adds/removes a product from the comparison tray (max COMPARE_LIMIT). */
export function CompareToggle({
  product,
  className,
  variant = "checkbox",
}: {
  product: Pick<BaseProduct, "id" | "title">;
  className?: string;
  variant?: "checkbox" | "button";
}) {
  const { t } = useI18n();
  const selected = useProductActivity((state) => state.compare.includes(product.id));
  const toggle = () => {
    const result = useProductActivity.getState().toggleCompare(product.id);
    if (result === "full") toast.warning(t("product.compareFull", { count: COMPARE_LIMIT }));
  };

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={selected}
        className={cn(
          "inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors [&_svg]:size-4",
          selected
            ? "border-primary bg-primary-soft text-primary-soft-fg"
            : "border-border bg-surface text-fg-muted hover:text-fg",
          className
        )}
      >
        <GitCompareArrows aria-hidden="true" />
        {selected ? t("product.compareRemove") : t("product.compareAdd")}
      </button>
    );
  }

  return (
    <label
      className={cn(
        "inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-fg-muted select-none hover:text-fg",
        className
      )}
    >
      <input
        type="checkbox"
        checked={selected}
        onChange={toggle}
        className="size-3.5"
        aria-label={`${t("product.compare")}: ${product.title}`}
      />
      {t("product.compare")}
    </label>
  );
}
