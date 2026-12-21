import { lazy, Suspense, useState } from "react";
import { Eye } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button } from "@nb/ui";
import type { RetailProduct } from "@/entities/product";

const loadDialog = () => import("./QuickViewDialog");
const QuickViewDialog = lazy(loadDialog);

/**
 * Opens a product's quick view. `icon`: round button over the card image (shown on hover and
 * keyboard focus, always on touch screens); `button`: "Quick view" secondary button (list cards);
 * `choose`: "Choose options" for products with colours, sizes or an age check. The dialog's code
 * loads on first use (warmed up on hover or focus).
 */
export function QuickViewButton({
  product,
  appearance = "icon",
  className,
}: {
  product: RetailProduct;
  appearance?: "icon" | "button" | "choose";
  className?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const preload = () => void loadDialog();
  const show = () => {
    setMounted(true);
    setOpen(true);
  };
  const events = { onClick: show, onPointerEnter: preload, onFocus: preload };

  return (
    <>
      {appearance === "icon" ? (
        <button
          type="button"
          {...events}
          aria-label={t("product.quickView.open", { name: product.title })}
          title={t("product.quickView.label")}
          aria-haspopup="dialog"
          className={cn(
            "grid size-8 cursor-pointer place-items-center rounded-full bg-surface/90 text-fg-muted opacity-0 shadow-card ring-1 ring-border backdrop-blur transition-[opacity,color,transform] duration-200 group-focus-within:opacity-100 group-hover:opacity-100 hover:scale-110 hover:text-fg focus-visible:opacity-100 active:scale-95 pointer-coarse:opacity-100",
            className
          )}
        >
          <Eye className="size-4" aria-hidden="true" />
        </button>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          {...events}
          aria-haspopup="dialog"
          aria-label={
            appearance === "choose"
              ? t("product.quickView.chooseNamed", { name: product.title })
              : t("product.quickView.open", { name: product.title })
          }
          className={cn("w-full", className)}
          icon={appearance === "button" ? <Eye aria-hidden="true" /> : undefined}
        >
          {appearance === "choose" ? t("card.chooseOptions") : t("product.quickView.label")}
        </Button>
      )}
      {mounted && (
        <Suspense fallback={null}>
          <QuickViewDialog product={product} open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
