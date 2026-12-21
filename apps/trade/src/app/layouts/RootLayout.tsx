import { useEffect, useRef } from "react";
import { Outlet, ScrollRestoration, useLocation, useNavigation } from "react-router";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Toaster } from "@nb/ui";
import { Header } from "@/widgets/header/Header";
import { MobileTabBar } from "@/widgets/header/MobileTabBar";
import { Footer } from "@/widgets/footer/Footer";
import { CartDrawer } from "@/widgets/cart-drawer/CartDrawer";
import { CommandPalette } from "@/widgets/command-palette/CommandPalette";
import { CompareTray } from "@nb/commerce/compare";

/** Thin progress bar while a lazy route chunk loads. */
export function RouteProgress() {
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 origin-left bg-linear-to-r from-primary to-accent transition-[transform,opacity] duration-500 ease-(--ease-out-expo) rtl:origin-right",
        busy ? "scale-x-75 opacity-100" : "scale-x-100 opacity-0"
      )}
    />
  );
}

/** After client-side navigation, move focus to <main> like a full page load would (WCAG 2.4.3). */
function useFocusMainOnNavigate() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const main = document.getElementById("main");
    if (main && !main.contains(document.activeElement)) main.focus({ preventScroll: true });
  }, [pathname]);
}

export function RootLayout() {
  const { t } = useI18n();
  useFocusMainOnNavigate();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="fixed start-3 top-3 z-[80] -translate-y-24 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-fg shadow-pop transition-transform focus:translate-y-0"
      >
        {t("common.skipToContent")}
      </a>
      <RouteProgress />
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <Footer />
      <MobileTabBar />
      <CompareTray />
      <CartDrawer />
      <CommandPalette />
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}
