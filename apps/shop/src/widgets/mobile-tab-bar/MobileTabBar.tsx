import { NavLink } from "react-router";
import { Flame, Heart, Home, LayoutGrid, UserRound } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useWishlistCount } from "@/entities/wishlist";
import { useCurrentCustomer } from "@/entities/customer";

/** Bottom navigation on phones (the cart lives in the header). */
export function MobileTabBar() {
  const { t } = useI18n();
  const wishlist = useWishlistCount();
  const customer = useCurrentCustomer();
  const tabs = [
    { to: "/", label: t("shell.home"), icon: Home, end: true },
    { to: "/products", label: t("shell.shop"), icon: LayoutGrid },
    { to: "/deals", label: t("shell.deals"), icon: Flame },
    { to: "/wishlist", label: t("shell.wishlist"), icon: Heart, badge: wishlist },
    { to: customer ? "/account" : "/login", label: t("shell.account"), icon: UserRound },
  ];
  return (
    <nav
      aria-label={t("shell.shop")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden print:hidden"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((tab) => (
          <li key={tab.label}>
            <NavLink
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  "relative flex h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium transition-colors",
                  isActive ? "text-primary" : "text-fg-muted hover:text-fg"
                )
              }
            >
              <tab.icon className="size-5" aria-hidden="true" />
              {tab.label}
              {tab.badge ? (
                <span className="absolute end-[calc(50%-1.25rem)] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[0.625rem] font-bold text-white tabular-nums">
                  {tab.badge > 99 ? "99+" : tab.badge}
                </span>
              ) : null}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
