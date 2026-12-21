import { Link } from "react-router";
import { ChevronDown, GitCompareArrows, LogIn, LogOut, ShoppingCart } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import {
  Button,
  MenuItem,
  MenuLabel,
  MenuLink,
  MenuSeparator,
  Popover,
  buttonVariants,
} from "@nb/ui";
import { useCartCount } from "@/entities/cart";
import { useProductActivity } from "@/entities/product";
import { RoleBadge, UserAvatar, useCurrentCompany, useCurrentUser } from "@/entities/user";
import { useSignOut } from "@/features/auth/useSignOut";
import { useAccountNavigation } from "@/widgets/account-nav/useAccountNavigation";

export function CartButton({ className }: { className?: string }) {
  const { t } = useI18n();
  const count = useCartCount();
  const bump = useUiStore((state) => state.cartBump);
  const user = useCurrentUser();
  const label = t("nav.cartWithCount", { count });
  if (!user)
    return (
      <Link
        to="/login?redirect=%2Fcart"
        aria-label={label}
        className={buttonVariants({ variant: "ghost", size: "icon", className })}
      >
        <ShoppingCart aria-hidden="true" />
      </Link>
    );
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={openCart}
      aria-label={label}
      className={cn("relative", className)}
    >
      <ShoppingCart key={bump} className={cn(bump > 0 && "animate-wiggle")} aria-hidden="true" />
      {count > 0 && (
        <span
          key={`b-${bump}`}
          className="absolute -end-0.5 -top-0.5 grid h-5 min-w-5 animate-pop place-items-center rounded-full bg-primary px-1 text-[0.6875rem] font-bold text-primary-fg tabular-nums ring-2 ring-surface"
        >
          {count > 999 ? "999+" : count}
        </span>
      )}
    </Button>
  );
}

export function CompareLink() {
  const { t } = useI18n();
  const count = useProductActivity((state) => state.compare.length);
  return (
    <Link
      to="/compare"
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-fg-muted hover:text-fg"
    >
      <GitCompareArrows className="size-4" aria-hidden="true" />
      {t("nav.compare")}
      {count > 0 && (
        <span className="grid size-5 place-items-center rounded-full bg-primary-soft text-xs text-primary-soft-fg tabular-nums">
          {count}
        </span>
      )}
    </Link>
  );
}

/** Avatar button with the account menu, or "Sign in" for guests. */
export function AccountMenu() {
  const { t } = useI18n();
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const sections = useAccountNavigation();
  const signOut = useSignOut();

  if (!user)
    return (
      <Link
        to="/login"
        className={buttonVariants({ variant: "secondary", size: "sm", className: "ms-1" })}
      >
        <LogIn aria-hidden="true" />
        <span className="hidden sm:inline">{t("nav.signIn")}</span>
      </Link>
    );

  return (
    <Popover
      role="menu"
      label={t("nav.accountMenu")}
      panelClassName="w-72 max-h-[min(80dvh,40rem)] overflow-y-auto"
      trigger={(props) => (
        <button
          {...props}
          type="button"
          className="flex cursor-pointer items-center gap-1.5 rounded-full p-0.5 pe-1.5 transition-colors hover:bg-surface-2"
        >
          {/* Named by content, not aria-label, so the visible initials never contradict the name. */}
          <span className="sr-only">{t("nav.accountMenu")}</span>
          <UserAvatar user={user} size="sm" />
          <ChevronDown className="size-3.5 text-fg-subtle" aria-hidden="true" />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center gap-3 px-2.5 py-2">
            <UserAvatar user={user} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-fg-subtle">{user.email}</p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-fg-muted">
                <span className="truncate">{company?.name}</span>
                <RoleBadge user={user} />
              </p>
            </div>
          </div>
          <MenuSeparator />
          {sections.map((section, index) => (
            <div key={section.id}>
              {index > 0 && <MenuSeparator />}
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
            {t("nav.signOut")}
          </MenuItem>
        </>
      )}
    </Popover>
  );
}
