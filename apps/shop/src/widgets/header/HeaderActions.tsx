import { Link } from "react-router";
import { ChevronDown, Heart, LogIn, LogOut, ShoppingBag } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import {
  Avatar,
  Button,
  MenuItem,
  MenuLabel,
  MenuLink,
  MenuSeparator,
  Popover,
  buttonVariants,
} from "@nb/ui";
import { initials } from "@nb/commerce/account";
import { useCartCount } from "@/entities/cart";
import { useCurrentCustomer } from "@/entities/customer";
import { useWishlistCount } from "@/entities/wishlist";
import { useSignOut } from "@/features/auth/useSignOut";
import { useAccountNavigation } from "@/widgets/account-nav/useAccountNavigation";

const countBadge =
  "absolute -end-0.5 -top-0.5 grid h-5 min-w-5 animate-pop place-items-center rounded-full px-1 text-[0.6875rem] font-bold tabular-nums ring-2 ring-surface";

export function CartButton({ className }: { className?: string }) {
  const { t } = useI18n();
  const count = useCartCount();
  const bump = useUiStore((state) => state.cartBump);
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={openCart}
      aria-label={t("shell.cartWithCount", { count })}
      className={cn("relative", className)}
    >
      <ShoppingBag key={bump} className={cn(bump > 0 && "animate-wiggle")} aria-hidden="true" />
      {count > 0 && (
        <span key={`b-${bump}`} className={cn(countBadge, "bg-primary text-primary-fg")}>
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Button>
  );
}

export function WishlistLink({ className }: { className?: string }) {
  const { t } = useI18n();
  const count = useWishlistCount();
  return (
    <Link
      to="/wishlist"
      aria-label={t("shell.wishlistWithCount", { count })}
      className={buttonVariants({
        variant: "ghost",
        size: "icon",
        className: cn("relative", className),
      })}
    >
      <Heart aria-hidden="true" />
      {count > 0 && (
        <span className={cn(countBadge, "bg-accent text-white")}>{count > 99 ? "99+" : count}</span>
      )}
    </Link>
  );
}

/** Avatar button with the account menu, or "Sign in" for guests. */
export function AccountMenu() {
  const { t } = useI18n();
  const customer = useCurrentCustomer();
  const sections = useAccountNavigation();
  const signOut = useSignOut();

  if (!customer)
    return (
      <Link
        to="/login"
        className={buttonVariants({ variant: "secondary", size: "sm", className: "ms-1" })}
      >
        <LogIn aria-hidden="true" />
        <span className="hidden sm:inline">{t("shell.signIn")}</span>
      </Link>
    );

  return (
    <Popover
      role="menu"
      label={t("shell.accountMenu")}
      panelClassName="w-72 max-h-[min(80dvh,40rem)] overflow-y-auto"
      trigger={(props) => (
        <button
          {...props}
          type="button"
          className="ms-1 flex cursor-pointer items-center gap-1.5 rounded-full p-0.5 pe-1.5 transition-colors hover:bg-surface-2"
        >
          <span className="sr-only">{t("shell.accountMenu")}</span>
          <Avatar name={customer.name} initials={initials(customer.name)} size="sm" />
          <ChevronDown className="size-3.5 text-fg-subtle" aria-hidden="true" />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center gap-3 px-2.5 py-2">
            <Avatar name={customer.name} initials={initials(customer.name)} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{customer.name}</p>
              <p className="truncate text-xs text-fg-subtle">{customer.email}</p>
            </div>
          </div>
          {sections.map((section) => (
            <div key={section.id}>
              <MenuSeparator />
              <MenuLabel>{section.label}</MenuLabel>
              {section.items.map((item) => (
                <MenuLink
                  key={item.to}
                  to={item.to}
                  onClick={close}
                  icon={<item.icon aria-hidden="true" />}
                >
                  <span className="flex items-center justify-between gap-2">
                    {item.label}
                    {item.badge ? (
                      <span className="rounded-full bg-danger px-1.5 text-[0.6875rem] font-semibold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
                </MenuLink>
              ))}
            </div>
          ))}
          <MenuSeparator />
          <MenuItem
            icon={<LogOut aria-hidden="true" />}
            onSelect={() => {
              close();
              signOut();
            }}
          >
            {t("shell.signOut")}
          </MenuItem>
        </>
      )}
    </Popover>
  );
}
