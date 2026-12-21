import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Flame, Gift, GitCompareArrows, Menu, Search, Sparkles, TrendingUp } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useUiStore } from "@nb/platform/model/ui-store";
import { Button, Dialog } from "@nb/ui";
import { SearchBox } from "@nb/commerce/search";
import { CurrencyMenu, LanguageMenu, ThemeMenu } from "@nb/commerce/preferences";
import { NotificationBell } from "@nb/commerce/notification";
import { CategoryNav } from "@nb/commerce/product";
import { Logo } from "@nb/commerce/shell";
import { useProductActivity } from "@/entities/product";
import { freeShippingThreshold, usePromotions } from "@/entities/promotion";
import { AccountMenu, CartButton, WishlistLink } from "./HeaderActions";
import { MobileMenu } from "./MobileMenu";

/** Rotating messages in the top bar (free-delivery threshold from the live promotions). */
function PromoTicker() {
  const { t, formatMoney } = useI18n();
  const promotions = usePromotions();
  const [now] = useState(() => Date.now());
  const threshold = freeShippingThreshold(promotions, now);
  const messages = [
    ...(threshold !== null
      ? [t("shell.promo.freeShipping", { amount: formatMoney(threshold) })]
      : []),
    t("shell.promo.returns"),
    t("shell.promo.rewards"),
  ];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((value) => (value + 1) % messages.length), 6000);
    return () => clearInterval(timer);
  }, [messages.length]);
  return (
    <p key={index} className="animate-fade-up truncate" aria-live="off">
      {messages[index % messages.length]}
    </p>
  );
}

function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);
  return scrolled;
}

const featureLink =
  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors hover:bg-surface-2";

/** Deals, new in, best sellers, gift cards and compare at the end of the category bar. */
function FeatureLinks() {
  const { t } = useI18n();
  const compareCount = useProductActivity((state) => state.compare.length);
  return (
    <div className="flex shrink-0 items-center gap-0.5 border-s border-border ps-2">
      <Link to="/deals" className={cn(featureLink, "text-danger")}>
        <Flame className="size-4" aria-hidden="true" />
        {t("shell.deals")}
      </Link>
      <Link to="/new" className={cn(featureLink, "text-fg-muted hover:text-fg")}>
        <Sparkles className="size-4" aria-hidden="true" />
        {t("shell.new")}
      </Link>
      <Link
        to="/bestsellers"
        className={cn(featureLink, "hidden text-fg-muted hover:text-fg 2xl:inline-flex")}
      >
        <TrendingUp className="size-4" aria-hidden="true" />
        {t("shell.bestsellers")}
      </Link>
      <Link
        to="/gift-cards"
        className={cn(featureLink, "hidden text-fg-muted hover:text-fg 2xl:inline-flex")}
      >
        <Gift className="size-4" aria-hidden="true" />
        {t("shell.giftCards")}
      </Link>
      {compareCount > 0 && (
        <Link to="/compare" className={cn(featureLink, "text-fg-muted hover:text-fg")}>
          <GitCompareArrows className="size-4" aria-hidden="true" />
          {t("shell.compare")}
          <span className="grid size-5 place-items-center rounded-full bg-primary-soft text-xs text-primary-soft-fg tabular-nums">
            {compareCount}
          </span>
        </Link>
      )}
    </div>
  );
}

export function Header() {
  const { t } = useI18n();
  const scrolled = useScrolled();
  const mobileMenuOpen = useUiStore((state) => state.mobileMenuOpen);
  const set = useUiStore((state) => state.set);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border bg-surface/85 backdrop-blur-xl transition-shadow duration-300 supports-[backdrop-filter]:bg-surface/75 print:hidden",
        scrolled && "shadow-card"
      )}
    >
      <div className="hidden bg-primary text-primary-fg md:block">
        <div className="container-page flex h-9 items-center justify-between gap-6 text-xs font-medium">
          <PromoTicker />
          <div className="flex shrink-0 items-center gap-4 opacity-90">
            <Link to="/order-status" className="hover:underline">
              {t("shell.trackOrder")}
            </Link>
            <Link to="/stores" className="hover:underline">
              {t("shell.stores")}
            </Link>
            <Link to="/help" className="hover:underline">
              {t("shell.help")}
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page flex h-16 items-center gap-2 md:gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="-ms-2 md:hidden"
          aria-label={t("shell.openMenu")}
          aria-expanded={mobileMenuOpen}
          onClick={() => set({ mobileMenuOpen: true })}
        >
          <Menu aria-hidden="true" />
        </Button>
        <Logo className="me-auto md:me-2" wordmarkFrom="md" />
        <div className="hidden min-w-0 flex-1 md:block md:max-w-2xl">
          <SearchBox inputId="site-search" />
        </div>
        <div className="flex items-center gap-0.5 md:ms-auto">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={t("shell.openSearch")}
            onClick={() => setSearchOpen(true)}
          >
            <Search aria-hidden="true" />
          </Button>
          <div className="hidden items-center lg:flex">
            <LanguageMenu compact />
            <CurrencyMenu />
            <ThemeMenu />
          </div>
          <NotificationBell />
          <WishlistLink className="hidden sm:inline-flex" />
          <CartButton />
          <div className="hidden md:block">
            <AccountMenu />
          </div>
        </div>
      </div>

      <CategoryNav end={<FeatureLinks />} />

      <MobileMenu open={mobileMenuOpen} onClose={() => set({ mobileMenuOpen: false })} />
      <Dialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        variant="sheet"
        title={t("shell.search")}
        hideTitle
        bodyClassName="min-h-[60dvh]"
      >
        {searchOpen && <SearchBox autoFocus onNavigate={() => setSearchOpen(false)} />}
      </Dialog>
    </header>
  );
}
