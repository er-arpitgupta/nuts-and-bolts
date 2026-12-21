import { NavLink, Outlet } from "react-router";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Avatar } from "@nb/ui";
import { initials } from "@nb/commerce/account";
import { useCurrentCustomer } from "@/entities/customer";
import { RequireCustomer } from "@/features/auth/guards";
import { useAccountNavigation } from "@/widgets/account-nav/useAccountNavigation";

/** Account area: navigation sidebar on large screens, a scrolling tab strip on small ones. */
function AccountShell() {
  const { t } = useI18n();
  const customer = useCurrentCustomer();
  const sections = useAccountNavigation();
  const items = sections.flatMap((section) => section.items);
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
      isActive
        ? "bg-primary-soft text-primary-soft-fg"
        : "text-fg-muted hover:bg-surface-2 hover:text-fg"
    );
  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:py-10">
      <aside className="hidden lg:block">
        <div className="sticky top-32 flex flex-col gap-5">
          {customer && (
            <div className="flex items-center gap-3 px-3">
              <Avatar name={customer.name} initials={initials(customer.name)} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{customer.name}</p>
                <p className="truncate text-xs text-fg-subtle">{customer.email}</p>
              </div>
            </div>
          )}
          <nav aria-label={t("shell.accountNav")} className="flex flex-col gap-4">
            {sections.map((section) => (
              <div key={section.id}>
                <p className="mb-1 px-3 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
                  {section.label}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {section.items.map((item) => (
                    <li key={item.to}>
                      <NavLink to={item.to} end={item.end} className={linkClass}>
                        <item.icon className="size-4 shrink-0" aria-hidden="true" />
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
              </div>
            ))}
          </nav>
        </div>
      </aside>
      <nav aria-label={t("shell.accountNav")} className="-mx-4 min-w-0 lg:hidden">
        <ul className="scrollbar-none flex gap-1 overflow-x-auto px-4">
          {items.map((item) => (
            <li key={item.to} className="shrink-0">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium whitespace-nowrap",
                    isActive
                      ? "border-primary bg-primary-soft text-primary-soft-fg"
                      : "border-border text-fg-muted"
                  )
                }
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}

export function AccountLayout() {
  return (
    <RequireCustomer>
      <AccountShell />
    </RequireCustomer>
  );
}
