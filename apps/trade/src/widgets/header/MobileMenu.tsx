import { Link, NavLink } from "react-router";
import {
  ChevronDown,
  GitCompareArrows,
  HelpCircle,
  LogIn,
  LogOut,
  Mail,
  UserPlus,
  Zap,
} from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Dialog, buttonVariants } from "@nb/ui";
import { categoryGroups, categoryPath, useCategoryLabel } from "@/entities/product";
import { RoleBadge, UserAvatar, useCurrentCompany, useCurrentUser } from "@/entities/user";
import { useSignOut } from "@/features/auth/useSignOut";
import { PreferencesForm } from "@nb/commerce/preferences";
import { useAccountNavigation } from "@/widgets/account-nav/useAccountNavigation";

/** Off-canvas navigation for phones: categories, account links and preferences. */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const sections = useAccountNavigation();
  const categoryLabel = useCategoryLabel();
  const signOut = useSignOut();

  const link =
    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-fg hover:bg-surface-2 [&_svg]:size-4 [&_svg]:text-fg-subtle";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="drawer-start"
      title={t("common.menu")}
      bodyClassName="px-3"
    >
      {user ? (
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-surface-2 p-3">
          <UserAvatar user={user} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-fg-subtle">{company?.name}</p>
            <RoleBadge user={user} />
          </div>
        </div>
      ) : (
        <div className="mb-4 flex flex-col gap-2">
          <Link to="/login" onClick={onClose} className={buttonVariants({})}>
            <LogIn aria-hidden="true" />
            {t("nav.signIn")}
          </Link>
          <Link
            to="/register"
            onClick={onClose}
            className={buttonVariants({ variant: "secondary" })}
          >
            <UserPlus aria-hidden="true" />
            {t("nav.register")}
          </Link>
        </div>
      )}

      <nav aria-label={t("nav.main")} className="flex flex-col gap-1">
        <h2 className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
          {t("nav.categories")}
        </h2>
        {categoryGroups().map((group) => (
          <details key={group.id} className="group">
            <summary
              className={cn(
                link,
                "cursor-pointer list-none justify-between [&::-webkit-details-marker]:hidden"
              )}
            >
              <span className="flex items-center gap-3">
                <group.icon aria-hidden="true" />
                {t(`catalog.group.${group.id}` as "catalog.group.home")}
              </span>
              <ChevronDown
                className="transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul className="ms-6 mb-1 flex flex-col border-s border-border ps-3">
              {group.categories.map((slug) => (
                <li key={slug}>
                  <NavLink
                    to={categoryPath(slug)}
                    onClick={onClose}
                    className="block rounded-md px-2 py-2 text-sm text-fg-muted hover:text-fg aria-[current=page]:font-semibold aria-[current=page]:text-primary"
                  >
                    {categoryLabel(slug)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </details>
        ))}
        <Link to="/products" onClick={onClose} className={cn(link, "text-primary")}>
          {t("nav.shopAll")}
        </Link>

        <h2 className="px-3 pt-4 pb-1 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
          {t("nav.section.shopping")}
        </h2>
        <Link to="/quick-order" onClick={onClose} className={link}>
          <Zap aria-hidden="true" />
          {t("nav.quickOrder")}
        </Link>
        <Link to="/compare" onClick={onClose} className={link}>
          <GitCompareArrows aria-hidden="true" />
          {t("nav.compare")}
        </Link>
        <Link to="/help" onClick={onClose} className={link}>
          <HelpCircle aria-hidden="true" />
          {t("nav.help")}
        </Link>
        <Link to="/contact" onClick={onClose} className={link}>
          <Mail aria-hidden="true" />
          {t("nav.contact")}
        </Link>

        {sections.map((section) => (
          <div key={section.id} className="flex flex-col gap-1">
            <h2 className="px-3 pt-4 pb-1 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
              {section.label}
            </h2>
            {section.items.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} onClick={onClose} className={link}>
                <item.icon aria-hidden="true" />
                <span className="flex-1">{item.label}</span>
                {item.badge ? (
                  <span className="rounded-full bg-danger px-1.5 text-xs font-semibold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <section className="mt-6 rounded-xl border border-border p-4">
        <h2 className="mb-4 text-sm font-semibold">{t("prefs.title")}</h2>
        <PreferencesForm compactTheme />
      </section>

      {user && (
        <button
          type="button"
          onClick={() => {
            onClose();
            signOut();
          }}
          className={cn(link, "mt-4 mb-2 w-full cursor-pointer text-danger [&_svg]:text-danger")}
        >
          <LogOut aria-hidden="true" />
          {t("nav.signOut")}
        </button>
      )}
    </Dialog>
  );
}
