import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import catalog from "@nb/test-utils/fixtures/products.json";
import { renderWithProviders } from "@nb/test-utils/render";
import { useUiStore } from "@nb/platform/model/ui-store";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import { useAlertStore } from "@/entities/alert";
import { useCartStore } from "@/entities/cart";
import { normalizeRetailProduct, type RetailProduct } from "@/entities/product";
import { useAgeConfirmation } from "@/features/age-gate/model/session";
import { VariantPicker } from "@/features/variant-picker/VariantPicker";
import { PurchaseActions } from "./PurchaseActions";
import { usePurchaseForm } from "./usePurchaseForm";

const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);
const byId = (id: number) => products.find((product) => product.id === id)!;

function BuyBox({ product }: { product: RetailProduct }) {
  const form = usePurchaseForm(product, { source: "test", idPrefix: "buy" });
  return (
    <>
      <VariantPicker
        product={product}
        selection={form.selection}
        onChange={form.setSelection}
        invalid={form.invalid}
        idPrefix="buy"
      />
      <PurchaseActions product={product} form={form} />
    </>
  );
}

describe("buy box", { timeout: 20_000 }, () => {
  it("asks for a size, then adds the chosen variant and opens the mini cart", async () => {
    const shirt = byId(85);
    const { user } = renderWithProviders(<BuyBox product={shirt} />);
    await user.click(screen.getByRole("button", { name: "Add to cart" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a size.");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "XS" }));
    expect(useCartStore.getState().lines).toEqual([]);

    await user.click(screen.getByRole("radio", { name: "M" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add to cart" }));
    const [line] = useCartStore.getState().lines;
    expect(line).toMatchObject({
      productId: 85,
      variantId: `85:${shirt.colors[0]!.id}:M`,
      quantity: 1,
    });
    expect(useUiStore.getState().cartOpen).toBe(true);
    useUiStore.getState().set({ cartOpen: false });
  });

  it("offers a back-in-stock alert for a sold-out colour", async () => {
    const { user } = renderWithProviders(<BuyBox product={byId(100)} />);
    await user.click(screen.getByRole("radio", { name: /Red, Sold out/ }));
    expect(screen.queryByRole("button", { name: "Add to cart" })).not.toBeInTheDocument();
    const form = screen.getByRole("form");
    await user.type(within(form).getByLabelText("Email address"), "not-an-email");
    await user.click(within(form).getByRole("button", { name: "Notify me" }));
    expect(within(form).getByRole("alert")).toHaveTextContent("valid email");
    await user.clear(within(form).getByLabelText("Email address"));
    await user.type(within(form).getByLabelText("Email address"), "Guest@Example.com");
    await user.click(within(form).getByRole("button", { name: "Notify me" }));
    expect(useAlertStore.getState().alerts[0]).toMatchObject({
      type: "back_in_stock",
      productId: 100,
      variantId: "100:red:-",
      customerId: null,
      email: "guest@example.com",
    });
    expect(await screen.findByText(/as soon as it's back/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel alert" }));
    expect(useAlertStore.getState().alerts).toEqual([]);
  });

  it("checks the age of guests before an 18+ product goes in the cart", async () => {
    useAgeConfirmation.getState().reset();
    const bike = products.find((product) => product.ageRestricted && product.stock > 0)!;
    const { user } = renderWithProviders(<BuyBox product={bike} />);
    await user.click(screen.getByRole("button", { name: "Add to cart" }));
    const dialog = await screen.findByRole("dialog", { name: "Confirm your age" });
    expect(useCartStore.getState().lines).toEqual([]);
    const birthDate = within(dialog).getByLabelText(/Date of birth/);
    await user.type(birthDate, "2015-01-01");
    await user.click(within(dialog).getByRole("button", { name: "Confirm and continue" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("18 or older");
    await user.clear(birthDate);
    await user.type(birthDate, "1990-01-01");
    await user.click(within(dialog).getByRole("button", { name: "Confirm and continue" }));
    await waitFor(() => expect(useCartStore.getState().lines).toHaveLength(1));
    expect(useAgeConfirmation.getState().confirmed).toBe(true);
    useAgeConfirmation.getState().reset();
    useUiStore.getState().set({ cartOpen: false });
  });

  it("pre-orders products that are not out yet", async () => {
    const phone = { ...byId(132) };
    expect(phone.preorderDate).not.toBeNull();
    const { user } = renderWithProviders(<BuyBox product={phone} />);
    expect(screen.getByText(/Expected to ship on/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pre-order" }));
    expect(useCartStore.getState().lines[0]).toMatchObject({ productId: 132 });
    useUiStore.getState().set({ cartOpen: false });
  });

  it("goes to checkout with Buy now", async () => {
    const navigate = vi.fn();
    const mascara = byId(1);
    const { user, router } = renderWithProviders(<BuyBox product={mascara} />);
    router.subscribe(navigate);
    await user.click(screen.getByRole("button", { name: "Buy now" }));
    expect(router.state.location.pathname).toBe("/checkout");
    expect(useCartStore.getState().lines[0]).toMatchObject({ productId: 1, quantity: 1 });
  });
});
