import { NavLink } from "react-router";
import { Home, LayoutGrid, ShoppingCart, UserRound, Zap } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useCartCount } from "@/entities/cart";
import { useCurrentUser } from "@/entities/user";

/** Bottom navigation on phones (thumb-reachable primary destinations). */
export function MobileTabBar() {
  const { t } = useI18n();
  const user = useCurrentUser();
  const count = useCartCount();
  const items = [
    { to: "/", label: t("nav.home"), icon: Home, end: true },
    { to: "/products", label: t("nav.products"), icon: LayoutGrid },
    { to: "/quick-order", label: t("nav.quickOrder"), icon: Zap },
    {
      to: user ? "/account" : "/login",
      label: user ? t("nav.account") : t("nav.signIn"),
      icon: UserRound,
    },
    { to: "/cart", label: t("nav.cart"), icon: ShoppingCart, badge: count },
  ];
  return (
    <nav
      aria-label={t("nav.main")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden print:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium transition-colors",
                  isActive ? "text-primary" : "text-fg-subtle"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      "grid h-7 w-12 place-items-center rounded-full transition-colors duration-300",
                      isActive && "bg-primary-soft"
                    )}
                  >
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="max-w-full truncate px-1">{item.label}</span>
                  {item.badge ? (
                    <span className="absolute start-1/2 top-1.5 ms-2 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] font-bold text-primary-fg">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
