import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import catalog from "@nb/test-utils/fixtures/products.json";
import { renderWithProviders } from "@nb/test-utils/render";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import { newCustomerRecord, useCustomersStore, useSessionStore } from "@/entities/customer";
import { useOrdersStore, type Order } from "@/entities/order";
import { normalizeRetailProduct } from "@/entities/product";
import { useReviewStore } from "@/entities/review";
import { WriteReviewDialog } from "./WriteReviewDialog";

const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);
const shirt = products.find((product) => product.id === 85)!;

describe("write a review", { timeout: 20_000 }, () => {
  it("validates the form and saves a pending review", async () => {
    const { user } = renderWithProviders(
      <WriteReviewDialog product={shirt} open onClose={() => undefined} />
    );
    const dialog = screen.getByRole("dialog", { name: "Write a review" });
    await user.click(within(dialog).getByRole("button", { name: "Submit review" }));
    expect(within(dialog).getByText("Choose a star rating.")).toBeInTheDocument();
    expect(within(dialog).getAllByText("This field is required.")).toHaveLength(3);
    expect(useReviewStore.getState().reviews).toEqual([]);

    await user.click(within(dialog).getByRole("radio", { name: "4 stars" }));
    await user.type(within(dialog).getByLabelText(/^Title/), "Soft and warm");
    await user.type(within(dialog).getByLabelText(/^Your review/), "Too short");
    await user.type(within(dialog).getByLabelText(/^Display name/), "Ana");
    await user.click(within(dialog).getByRole("radio", { name: "Runs large" }));
    await user.click(within(dialog).getByRole("button", { name: "Submit review" }));
    expect(within(dialog).getByText(/at least 20 characters/)).toBeInTheDocument();

    await user.click(within(dialog).getByLabelText(/^Your review/));
    await user.paste(", but great flannel overall.");
    await user.click(within(dialog).getByRole("button", { name: "Submit review" }));
    expect(useReviewStore.getState().reviews[0]).toMatchObject({
      productId: 85,
      customerId: null,
      name: "Ana",
      rating: 4,
      title: "Soft and warm",
      fit: "large",
      status: "pending",
      verifiedPurchase: false,
    });
    expect(within(dialog).getByRole("status")).toHaveTextContent("published after moderation");
  });

  it("marks reviews of bought products as verified purchases", async () => {
    const customer = newCustomerRecord({ name: "Emma Wilson", email: "emma@example.com" });
    useCustomersStore.getState().replaceAll([customer]);
    useSessionStore
      .getState()
      .setSession({ customerId: customer.id, expiresAt: Date.now() + 60_000 });
    useOrdersStore.getState().replaceAll({
      orders: [
        {
          customerId: customer.id,
          status: "delivered",
          createdAt: "2026-11-01T00:00:00.000Z",
          lines: [{ productId: 85, gift: false }],
        } as unknown as Order,
      ],
      returns: [],
    });
    const { user } = renderWithProviders(
      <WriteReviewDialog product={shirt} open onClose={() => undefined} />
    );
    const dialog = screen.getByRole("dialog", { name: "Write a review" });
    expect(within(dialog).getByText(/Verified purchase/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^Display name/)).toHaveValue("Emma W.");
    await user.click(within(dialog).getByRole("radio", { name: "5 stars" }));
    await user.type(within(dialog).getByLabelText(/^Title/), "Love it");
    await user.click(within(dialog).getByLabelText(/^Your review/));
    await user.paste("Great fit and lovely colours, would buy again.");
    await user.click(within(dialog).getByRole("button", { name: "Submit review" }));
    expect(useReviewStore.getState().reviews[0]).toMatchObject({
      customerId: customer.id,
      verifiedPurchase: true,
      fit: null,
    });
  });
});
