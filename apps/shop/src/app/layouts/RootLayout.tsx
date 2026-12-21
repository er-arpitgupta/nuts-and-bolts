import { lazy, Suspense, useEffect, useRef } from "react";
import { Outlet, ScrollRestoration, useLocation, useNavigation } from "react-router";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Toaster } from "@nb/ui";
import { CompareTray } from "@nb/commerce/compare";
import { track } from "@/entities/analytics";
import { CartReminder } from "@/features/cart-reminder/CartReminder";
import { ChatWidget } from "@/features/chat/ChatWidget";
import { ConsentBanner } from "@/features/consent/ConsentBanner";
import { CartDrawer } from "@/widgets/cart-drawer/CartDrawer";
import { Footer } from "@/widgets/footer/Footer";
import { Header } from "@/widgets/header/Header";
import { MobileTabBar } from "@/widgets/mobile-tab-bar/MobileTabBar";

/** Checks stock and price alerts in the background (its own chunk, off the start-up path). */
const AlertWatcher = lazy(() =>
  import("@/features/product-alerts/AlertWatcher").then((module) => ({
    default: module.AlertWatcher,
  }))
);

/** Thin progress bar while a lazy route chunk loads. */
function RouteProgress() {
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
    track("page_view", { path: pathname });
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
      <CartReminder />
      <ChatWidget />
      <ConsentBanner />
      <Suspense fallback={null}>
        <AlertWatcher />
      </Suspense>
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}
