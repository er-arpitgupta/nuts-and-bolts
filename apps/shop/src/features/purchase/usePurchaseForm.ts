import { useState } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import { toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import {
  SUBSCRIBE_DISCOUNT_PERCENT,
  cartActions,
  maxQuantityFor,
  useCartStore,
  type SubscriptionInterval,
} from "@/entities/cart";
import {
  useColorLabel,
  useLivePrice,
  variantLabel,
  type ProductVariant,
  type RetailProduct,
} from "@/entities/product";
import { useAgeGate } from "@/features/age-gate/useAgeGate";
import { focusOptionGroup } from "@/features/variant-picker/focus";
import {
  initialSelection,
  missingOptions,
  selectedVariant,
  type OptionKind,
  type Selection,
} from "@/features/variant-picker/model/selection";

/** What the buy button can do for the current choice. */
type PurchaseState = "available" | "preorder" | "soldOut" | "limit" | "underage";

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * State and actions of a buy box (product page, quick view, sticky bar): colour/size choice,
 * quantity within stock and the per-order limit, one-off or subscribe & save, and "Add to cart" /
 * "Buy now" with option validation (focus moves to the missing option) and the 18+ age check.
 * Adding opens the mini cart; "Buy now" continues to checkout.
 */
export function usePurchaseForm(
  product: RetailProduct,
  {
    initialVariantId = null,
    onVariantChange,
    onAdded,
    source,
    idPrefix,
  }: {
    initialVariantId?: string | null;
    onVariantChange?: (variant: ProductVariant | null) => void;
    /** Called after the product went in the cart (e.g. to close a quick view). */
    onAdded?: () => void;
    /** Where the purchase started, for analytics ("pdp", "quick_view", "sticky_bar"…). */
    source: string;
    /** Prefix of the option groups' ids (see VariantPicker). */
    idPrefix: string;
  }
) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const colorLabel = useColorLabel();
  const bump = useUiStore((state) => state.bumpCart);
  const ageGate = useAgeGate(product);
  const live = useLivePrice(product);
  const [selection, setSelectionState] = useState<Selection>(() =>
    initialSelection(product, initialVariantId)
  );
  const [requested, setQuantity] = useState(1);
  const [subscription, setSubscription] = useState<SubscriptionInterval | null>(null);
  const [invalid, setInvalid] = useState<OptionKind[]>([]);

  const variant = selectedVariant(product, selection);
  const complete = product.variants.length === 0 || variant !== null;
  const variantId = variant?.id ?? null;
  const plan = product.subscribable ? subscription : null;
  const max = maxQuantityFor(product, variantId);
  const inCart = useCartStore((state) =>
    state.lines
      .filter(
        (line) =>
          line.productId === product.id &&
          line.variantId === variantId &&
          line.subscription === plan
      )
      .reduce((sum, line) => sum + line.quantity, 0)
  );
  const remaining = Math.max(max - inCart, 0);
  const soldOut = !product.preorderDate && (complete ? max === 0 : product.stock === 0);
  const state: PurchaseState =
    ageGate.status === "underage"
      ? "underage"
      : soldOut
        ? "soldOut"
        : complete && remaining === 0
          ? "limit"
          : product.preorderDate
            ? "preorder"
            : "available";
  const quantity = Math.min(Math.max(requested, 1), Math.max(remaining, 1));
  const unitPrice = plan ? round2(live.price * (1 - SUBSCRIBE_DISCOUNT_PERCENT / 100)) : live.price;
  const label = variantLabel(variant, colorLabel);

  const setSelection = (next: Selection) => {
    setSelectionState(next);
    const stillMissing = missingOptions(product, next);
    setInvalid((current) => current.filter((kind) => stillMissing.includes(kind)));
    onVariantChange?.(selectedVariant(product, next));
  };

  /** Adds the choice to the cart (or goes to checkout); false when something is missing. */
  const submit = (mode: "cart" | "buyNow" = "cart"): boolean => {
    const missing = missingOptions(product, selection);
    if (missing.length) {
      setInvalid(missing);
      focusOptionGroup(idPrefix, missing[0]!);
      return false;
    }
    if (state !== "available" && state !== "preorder") return false;
    ageGate.request(() => {
      cartActions.add(product, { variantId, quantity, subscription: plan });
      bump();
      track("add_to_cart", {
        productId: product.id,
        variantId,
        quantity,
        price: unitPrice,
        subscription: plan,
        source,
      });
      onAdded?.();
      if (mode === "buyNow") {
        track("begin_checkout", { source: "buy_now", productId: product.id });
        void navigate("/checkout");
        return;
      }
      toast.success(t("card.added"), {
        description: label ? `${product.title} · ${label}` : product.title,
        action: { label: t("card.viewCart"), onClick: openCart },
      });
      openCart();
    });
    return true;
  };

  return {
    selection,
    setSelection,
    variant,
    variantId,
    variantLabel: label,
    complete,
    invalid,
    quantity,
    setQuantity,
    /** Most units that can still be added for this choice. */
    maxQuantity: Math.max(remaining, 1),
    inCart,
    subscription: plan,
    setSubscription,
    state,
    /** Today's unit price of the choice (flash sale and subscribe & save included). */
    unitPrice,
    live,
    submit,
    ageDialog: ageGate.dialog,
    idPrefix,
  };
}

export type PurchaseForm = ReturnType<typeof usePurchaseForm>;
