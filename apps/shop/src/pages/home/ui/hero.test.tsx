import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import catalog from "@nb/test-utils/fixtures/products.json";
import { renderWithProviders } from "@nb/test-utils/render";
import { sellsCategory, type RawProduct } from "@nb/commerce/product";
import { normalizeRetailProduct } from "@/entities/product";
import { HeroCarousel, type HeroSlide } from "./HeroCarousel";

const products = (catalog as { products: RawProduct[] }).products
  .filter((raw) => sellsCategory("shop", String(raw.category)))
  .map(normalizeRetailProduct);
const slides: HeroSlide[] = [
  { id: "editorial", href: "/products", products: products.slice(0, 3) },
  { id: "deals", href: "/deals", products: products.slice(3, 6), values: { percent: "40%" } },
  { id: "tech", href: "/products", products: products.slice(6, 9) },
];

const visibleSlide = () =>
  screen
    .getAllByRole("group", { hidden: true })
    .findIndex((slide) => slide.getAttribute("aria-hidden") === "false");

afterEach(() => {
  vi.useRealTimers();
});

describe("hero carousel", () => {
  it("moves with the buttons and the dots, and pauses on request", () => {
    renderWithProviders(<HeroCarousel slides={slides} />);
    expect(screen.getByRole("region", { name: "Featured campaigns" })).toBeInTheDocument();
    expect(visibleSlide()).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    expect(visibleSlide()).toBe(1);
    expect(
      screen.getByRole("heading", { level: 2, name: "Save up to 40% today" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));
    expect(visibleSlide()).toBe(2);
    const dot = screen.getByRole("button", { name: /Show slide 1/ });
    fireEvent.click(dot);
    expect(dot).toHaveAttribute("aria-current", "true");
    fireEvent.click(screen.getByRole("button", { name: "Pause the slideshow" }));
    expect(screen.getByRole("button", { name: "Play the slideshow" })).toBeInTheDocument();
  });

  it("plays by itself, but not while hovered or after pausing", () => {
    vi.useFakeTimers();
    renderWithProviders(<HeroCarousel slides={slides} />);
    act(() => vi.advanceTimersByTime(7000));
    expect(visibleSlide()).toBe(1);
    fireEvent.focusIn(screen.getByRole("button", { name: "Next slide" }));
    act(() => vi.advanceTimersByTime(14_000));
    expect(visibleSlide()).toBe(1);
    fireEvent.focusOut(screen.getByRole("button", { name: "Next slide" }));
    fireEvent.click(screen.getByRole("button", { name: "Pause the slideshow" }));
    act(() => vi.advanceTimersByTime(14_000));
    expect(visibleSlide()).toBe(1);
  });
});
