import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Menu, Search, Zap } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { formatMoney } from "@nb/platform/lib/money";
import { SUPPORT_PHONE } from "@nb/platform/config/env";
import { useUiStore } from "@nb/platform/model/ui-store";
import { Button, Dialog } from "@nb/ui";
import { FREE_SHIPPING_THRESHOLD } from "@/entities/cart";
import { SearchBox } from "@nb/commerce/search";
import { CurrencyMenu, LanguageMenu, ThemeMenu } from "@nb/commerce/preferences";
import { NotificationBell } from "@nb/commerce/notification";
import { AccountMenu, CartButton, CompareLink } from "./HeaderActions";
import { CategoryNav } from "@nb/commerce/product";
import { Logo } from "@nb/commerce/shell";
import { MobileMenu } from "./MobileMenu";

/** Rotating promotional messages in the top bar. */
function PromoTicker() {
  const { t, locale } = useI18n();
  const messages = [
    t("nav.freeShippingPromo", { amount: formatMoney(FREE_SHIPPING_THRESHOLD, "USD", locale) }),
    t("nav.bulkPromo"),
    t("nav.netTermsPromo"),
  ];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((value) => (value + 1) % messages.length), 6000);
    return () => clearInterval(timer);
  }, [messages.length]);
  return (
    <p key={index} className="animate-fade-up truncate" aria-live="off">
      {messages[index]}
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
      <div className="hidden bg-fg text-bg md:block dark:border-b dark:border-border dark:bg-surface-2 dark:text-fg">
        <div className="container-page flex h-9 items-center justify-between gap-6 text-xs">
          <PromoTicker />
          <div className="flex shrink-0 items-center gap-4 text-bg/80 dark:text-fg-muted">
            <span className="hidden xl:inline">
              {t("nav.salesLine", { phone: `\u2066${SUPPORT_PHONE}\u2069` })}
            </span>
            <Link to="/help" className="hover:text-bg dark:hover:text-fg">
              {t("nav.help")}
            </Link>
            <Link to="/contact" className="hover:text-bg dark:hover:text-fg">
              {t("nav.contact")}
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page flex h-16 items-center gap-2 md:gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="-ms-2 md:hidden"
          aria-label={t("nav.openMenu")}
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
            aria-label={t("nav.openSearch")}
            onClick={() => setSearchOpen(true)}
          >
            <Search aria-hidden="true" />
          </Button>
          <Link
            to="/quick-order"
            className="hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg xl:inline-flex"
          >
            <Zap className="size-4 text-accent" aria-hidden="true" />
            {t("nav.quickOrder")}
          </Link>
          <div className="hidden items-center md:flex">
            <LanguageMenu compact />
            <CurrencyMenu />
            <ThemeMenu />
          </div>
          <NotificationBell />
          <CartButton />
          <div className="hidden md:block">
            <AccountMenu />
          </div>
        </div>
      </div>

      <CategoryNav end={<CompareLink />} />

      <MobileMenu open={mobileMenuOpen} onClose={() => set({ mobileMenuOpen: false })} />
      <Dialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        variant="sheet"
        title={t("nav.search")}
        hideTitle
        bodyClassName="min-h-[60dvh]"
      >
        {searchOpen && <SearchBox autoFocus onNavigate={() => setSearchOpen(false)} />}
      </Dialog>
    </header>
  );
}
