import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronRight, FileText, ListChecks, RotateCcw, Zap } from "lucide-react";
import { useMinuteClock } from "@nb/platform/hooks/useMinuteClock";
import { Trans, useI18n } from "@nb/platform/i18n";
import { buttonVariants } from "@nb/ui";
import { useVisibleLists } from "@/entities/list";
import { useOrders } from "@/entities/order";
import { useQuotes } from "@/entities/quote";
import { UserAvatar, firstName, useCurrentCompany, type User } from "@/entities/user";
import { welcomeSummary, lastOrderLines } from "../model/home";

function QuickLink({
  to,
  icon,
  label,
  meta,
}: {
  to: string;
  icon: ReactNode;
  label: ReactNode;
  meta: ReactNode;
}) {
  return (
    <li>
      <Link
        to={to}
        className="group flex h-full items-center gap-3 rounded-xl border border-border bg-surface/80 p-3 backdrop-blur transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-card"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-soft-fg [&_svg]:size-4">
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-fg">{label}</span>
          <span className="block truncate text-xs text-fg-muted">{meta}</span>
        </span>
        <ChevronRight
          className="size-4 shrink-0 flip-rtl text-fg-subtle transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

/** Signed-in shortcut bar: last order, lists, open quotes and quick order. */
export function WelcomeBanner({ user }: { user: User }) {
  const { t, formatDate } = useI18n();
  const company = useCurrentCompany();
  const orders = useOrders();
  const quotes = useQuotes();
  const lists = useVisibleLists(user.id, user.companyId);
  const now = useMinuteClock();
  const { lastOrder, openQuotes } = welcomeSummary({ userId: user.id, orders, quotes, now });

  return (
    <section
      aria-labelledby="home-welcome"
      className="animate-fade-up rounded-3xl border border-border bg-linear-to-br from-primary-soft via-surface to-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col gap-5">
        <div className="flex min-w-0 items-center gap-4">
          <UserAvatar user={user} size="lg" />
          <div className="min-w-0">
            <h2 id="home-welcome" className="text-lg font-semibold text-fg sm:text-xl">
              {t("home.welcome.title", { name: firstName(user.name) })}
            </h2>
            {company && (
              <p className="truncate text-sm text-fg-muted">
                {t("home.welcome.company", { company: company.name })}
              </p>
            )}
          </div>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <QuickLink
            to={lastOrder ? `/account/orders/${lastOrder.number}` : "/products"}
            icon={<RotateCcw aria-hidden="true" />}
            label={lastOrder ? t("home.welcome.reorder") : t("home.welcome.startOrder")}
            meta={
              lastOrder
                ? lastOrderLines(
                    t("home.welcome.lastOrder", {
                      number: lastOrder.number,
                      date: formatDate(lastOrder.createdAt),
                    }),
                    lastOrder.number
                  ).map((line) => (
                    <span key={line} className="block truncate">
                      {line}
                    </span>
                  ))
                : t("home.welcome.noOrders")
            }
          />
          <QuickLink
            to="/account/lists"
            icon={<ListChecks aria-hidden="true" />}
            label={t("nav.lists")}
            meta={t("home.welcome.lists", { count: lists.length })}
          />
          <QuickLink
            to="/account/quotes"
            icon={<FileText aria-hidden="true" />}
            label={t("nav.quotes")}
            meta={t("home.welcome.quotes", { count: openQuotes })}
          />
          <QuickLink
            to="/quick-order"
            icon={<Zap aria-hidden="true" />}
            label={t("nav.quickOrder")}
            meta={t("home.welcome.quickOrderHint")}
          />
        </ul>
      </div>
    </section>
  );
}

/** Guests: prices are account-specific, so invite them to sign in or open an account. */
export function GuestBanner() {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="home-guest"
      className="flex flex-col gap-4 rounded-3xl border border-border bg-linear-to-br from-primary-soft via-surface to-surface p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div className="min-w-0">
        <h2 id="home-guest" className="text-lg font-semibold text-fg">
          {t("home.guest.title")}
        </h2>
        <p className="mt-1 text-sm text-fg-muted">
          <Trans
            k="catalog.signInForPrices"
            tags={{
              login: (children) => (
                <Link to="/login" className="font-medium text-primary hover:underline">
                  {children}
                </Link>
              ),
              register: (children) => (
                <Link to="/register" className="font-medium text-primary hover:underline">
                  {children}
                </Link>
              ),
            }}
          />
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Link to="/register" className={buttonVariants({ variant: "secondary" })}>
          {t("nav.register")}
        </Link>
        <Link to="/login" className={buttonVariants()}>
          {t("nav.signIn")}
        </Link>
      </div>
    </section>
  );
}
