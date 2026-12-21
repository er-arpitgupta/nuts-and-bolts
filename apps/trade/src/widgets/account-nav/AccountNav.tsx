import { NavLink } from "react-router";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge } from "@nb/ui";
import { RoleBadge, UserAvatar, useCurrentCompany, useCurrentUser } from "@/entities/user";
import { useAccountNavigation } from "./useAccountNavigation";

/** Sidebar of the account and admin area; a horizontal, scrollable strip on small screens. */
export function AccountNav() {
  const { t } = useI18n();
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const sections = useAccountNavigation();
  if (!user) return null;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors [&_svg]:size-4 [&_svg]:shrink-0",
      isActive
        ? "bg-primary-soft text-primary-soft-fg"
        : "text-fg-muted hover:bg-surface-2 hover:text-fg"
    );

  return (
    <>
      <nav
        aria-label={t("nav.account")}
        className="-mx-4 scrollbar-none flex gap-1.5 overflow-x-auto px-4 pb-1 lg:hidden print:hidden"
      >
        {sections
          .flatMap((section) => section.items)
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors [&_svg]:size-4",
                  isActive
                    ? "border-primary bg-primary-soft text-primary-soft-fg"
                    : "border-border bg-surface text-fg-muted"
                )
              }
            >
              <item.icon aria-hidden="true" />
              {item.label}
              {item.badge ? (
                <Badge tone="danger" className="px-1.5 py-0">
                  {item.badge}
                </Badge>
              ) : null}
            </NavLink>
          ))}
      </nav>

      <aside className="hidden lg:block print:hidden">
        <div className="sticky top-42 flex flex-col gap-6">
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card">
            <UserAvatar user={user} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-fg">{user.name}</p>
              <p className="truncate text-xs text-fg-subtle">{company?.name}</p>
              <RoleBadge user={user} />
            </div>
          </div>
          <nav aria-label={t("nav.account")} className="flex flex-col gap-5">
            {sections.map((section) => (
              <div key={section.id}>
                <h2 className="mb-1.5 px-3 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
                  {section.label}
                </h2>
                <ul className="flex flex-col gap-0.5">
                  {section.items.map((item) => (
                    <li key={item.to}>
                      <NavLink to={item.to} end={item.end} className={linkClass}>
                        <item.icon aria-hidden="true" />
                        <span className="flex-1">{item.label}</span>
                        {item.badge ? (
                          <Badge tone="danger" className="px-1.5 py-0">
                            {item.badge}
                          </Badge>
                        ) : null}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
}
