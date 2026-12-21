import { Link, NavLink } from "react-router";
import {
  ChevronRight,
  Flame,
  Gift,
  HelpCircle,
  LogOut,
  MapPin,
  Newspaper,
  Package,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { Avatar, Dialog, buttonVariants } from "@nb/ui";
import { initials } from "@nb/commerce/account";
import { commerceConfig } from "@nb/commerce/config";
import { PreferencesForm } from "@nb/commerce/preferences";
import { categoryPath, useCategoryLabel } from "@/entities/product";
import { useCurrentCustomer } from "@/entities/customer";
import { useSignOut } from "@/features/auth/useSignOut";
import { useAccountNavigation } from "@/widgets/account-nav/useAccountNavigation";

const rowClass =
  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-2";

/** Phone navigation drawer: account, featured collections, categories, service and preferences. */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const customer = useCurrentCustomer();
  const sections = useAccountNavigation();
  const categoryLabel = useCategoryLabel();
  const signOut = useSignOut();
  const groups = commerceConfig().categoryGroups;
  const featured = [
    { to: "/deals", label: t("shell.deals"), icon: Flame, tone: "text-danger" },
    { to: "/new", label: t("shell.new"), icon: Sparkles, tone: "text-primary" },
    { to: "/bestsellers", label: t("shell.bestsellers"), icon: TrendingUp, tone: "text-accent" },
    { to: "/gift-cards", label: t("shell.giftCards"), icon: Gift, tone: "text-primary" },
  ];
  const service = [
    { to: "/order-status", label: t("shell.trackOrder"), icon: Package },
    { to: "/stores", label: t("shell.stores"), icon: MapPin },
    { to: "/blog", label: t("shell.journal"), icon: Newspaper },
    { to: "/help", label: t("shell.help"), icon: HelpCircle },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="drawer-start"
      title={t("shell.openMenu")}
      hideTitle
    >
      <nav aria-label={t("shell.openMenu")} className="flex flex-col gap-6 pb-6">
        {customer ? (
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2/70 p-3">
            <Avatar name={customer.name} initials={initials(customer.name)} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {t("shell.hello", { name: customer.name.split(" ")[0] ?? customer.name })}
              </p>
              <p className="truncate text-xs text-fg-subtle">{customer.email}</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl bg-primary-soft p-4">
            <p className="text-sm text-primary-soft-fg">{t("shell.guestHello")}</p>
            <div className="grid grid-cols-2 gap-2">
              <Link onClick={onClose} to="/login" className={buttonVariants({ size: "sm" })}>
                {t("shell.signIn")}
              </Link>
              <Link
                onClick={onClose}
                to="/register"
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                {t("shell.register")}
              </Link>
            </div>
          </div>
        )}

        <ul className="grid grid-cols-2 gap-2">
          {featured.map((item) => (
            <li key={item.to}>
              <Link
                onClick={onClose}
                to={item.to}
                className="flex flex-col gap-2 rounded-2xl border border-border p-3 text-sm font-semibold transition-colors hover:bg-surface-2"
              >
                <item.icon className={cn("size-5", item.tone)} aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <section aria-labelledby="mobile-categories">
          <h2
            id="mobile-categories"
            className="mb-2 px-3 text-xs font-semibold tracking-wide text-fg-subtle uppercase"
          >
            {t("shell.categories")}
          </h2>
          <ul className="flex flex-col">
            {groups.map((group) => (
              <li key={group.id}>
                <details className="group">
                  <summary
                    className={cn(
                      rowClass,
                      "cursor-pointer list-none [&::-webkit-details-marker]:hidden"
                    )}
                  >
                    <group.icon className="size-4 text-fg-subtle" aria-hidden="true" />
                    <span className="flex-1">{t(`catalog.group.${group.id}` as MessageKey)}</span>
                    <ChevronRight
                      className="size-4 text-fg-subtle transition-transform group-open:rotate-90 rtl:rotate-180 rtl:group-open:rotate-90"
                      aria-hidden="true"
                    />
                  </summary>
                  <ul className="ms-10 flex flex-col border-s border-border ps-2">
                    {group.categories.map((slug) => (
                      <li key={slug}>
                        <NavLink
                          onClick={onClose}
                          to={categoryPath(slug)}
                          className="block rounded-md px-2 py-2 text-sm text-fg-muted hover:text-fg"
                        >
                          {categoryLabel(slug)}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
            <li>
              <Link onClick={onClose} to="/products" className={cn(rowClass, "text-primary")}>
                {t("shell.allProducts")}
              </Link>
            </li>
          </ul>
        </section>

        {sections.map((section) => (
          <section key={section.id} aria-label={section.label}>
            <h2 className="mb-2 px-3 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
              {section.label}
            </h2>
            <ul className="flex flex-col">
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    onClick={onClose}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(rowClass, isActive && "bg-primary-soft text-primary-soft-fg")
                    }
                  >
                    <item.icon className="size-4 text-fg-subtle" aria-hidden="true" />
                    <span className="flex-1">{item.label}</span>
                    {item.badge ? (
                      <span className="rounded-full bg-danger px-1.5 text-[0.6875rem] font-semibold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section aria-label={t("shell.footer.service")}>
          <h2 className="mb-2 px-3 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
            {t("shell.footer.service")}
          </h2>
          <ul className="flex flex-col">
            {service.map((item) => (
              <li key={item.to}>
                <Link onClick={onClose} to={item.to} className={rowClass}>
                  <item.icon className="size-4 text-fg-subtle" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-label={t("shell.preferences")}
          className="rounded-2xl border border-border p-4"
        >
          <h2 className="mb-3 text-sm font-semibold">{t("shell.preferences")}</h2>
          <PreferencesForm compactTheme />
        </section>

        {customer && (
          <button
            type="button"
            onClick={() => {
              onClose();
              signOut();
            }}
            className={cn(rowClass, "cursor-pointer text-danger")}
          >
            <LogOut className="size-4" aria-hidden="true" />
            {t("shell.signOut")}
          </button>
        )}
      </nav>
    </Dialog>
  );
}
