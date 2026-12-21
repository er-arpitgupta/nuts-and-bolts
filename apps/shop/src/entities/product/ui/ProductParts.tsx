import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Badge, type Tone } from "@nb/ui";
import type { ColorOption, ProductBadge, RetailProduct } from "../model/types";
import { useColorLabel, useLivePrice } from "./hooks";

/** Price with the compare-at price struck through and the saving, for cards and the PDP. */
export function ProductPrice({
  product,
  size = "md",
  className,
}: {
  product: RetailProduct;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { t, formatMoney } = useI18n();
  const { price, compareAt, percent } = useLivePrice(product);
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span
        className={cn(
          "font-semibold tracking-tight tabular-nums",
          compareAt ? "text-danger" : "text-fg",
          size === "lg" ? "text-3xl" : size === "sm" ? "text-sm" : "text-lg"
        )}
      >
        {compareAt ? (
          <>
            <span className="sr-only">{t("card.now", { price: formatMoney(price) })}</span>
            <span aria-hidden="true">{formatMoney(price)}</span>
          </>
        ) : (
          formatMoney(price)
        )}
      </span>
      {compareAt && (
        <>
          <s className="text-sm text-fg-subtle tabular-nums">
            <span className="sr-only">{t("card.was", { price: formatMoney(compareAt) })}</span>
            <span aria-hidden="true">{formatMoney(compareAt)}</span>
          </s>
          <span className="text-xs font-semibold text-danger">
            {t("card.off", { percent: `${percent}%` })}
          </span>
        </>
      )}
    </p>
  );
}

const BADGE_TONE: Record<ProductBadge, Tone> = {
  sale: "danger",
  new: "info",
  bestseller: "accent",
  limited: "warning",
  preorder: "primary",
};

/** Up to `max` merchandising badges ("Sale", "New", "Best seller"…), flash deals first. */
export function ProductBadges({
  product,
  max = 2,
  className,
}: {
  product: RetailProduct;
  max?: number;
  className?: string;
}) {
  const { t } = useI18n();
  const { flash } = useLivePrice(product);
  const badges = product.badges.slice(0, flash ? max - 1 : max);
  if (!flash && !badges.length) return null;
  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      {flash && (
        <Badge tone="danger" className="bg-danger text-white ring-0 dark:text-bg">
          {t("card.flash")}
        </Badge>
      )}
      {badges.map((badge) => (
        <Badge key={badge} tone={BADGE_TONE[badge]}>
          {t(`card.badge.${badge}`)}
        </Badge>
      ))}
    </span>
  );
}

/** Small colour dots on product cards ("+2" when there are more). */
export function ColorDots({
  colors,
  max = 4,
  className,
}: {
  colors: readonly ColorOption[];
  max?: number;
  className?: string;
}) {
  const { t } = useI18n();
  const label = useColorLabel();
  if (!colors.length) return null;
  return (
    <span
      className={cn("flex items-center gap-1", className)}
      role="img"
      aria-label={`${t("card.colors", { count: colors.length })}: ${colors.map((color) => label(color.id)).join(", ")}`}
    >
      {colors.slice(0, max).map((color) => (
        <span
          key={color.id}
          className="size-3 rounded-full ring-1 ring-border-strong ring-inset"
          style={{ backgroundColor: color.hex }}
          aria-hidden="true"
        />
      ))}
      {colors.length > max && (
        <span className="text-xs text-fg-subtle" aria-hidden="true">
          +{colors.length - max}
        </span>
      )}
    </span>
  );
}
