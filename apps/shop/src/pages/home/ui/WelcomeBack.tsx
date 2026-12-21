import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronRight, Heart, Package, UserRound } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Avatar } from "@nb/ui";
import { firstName, initials } from "@nb/commerce/account";
import type { Customer } from "@/entities/customer";
import { useCustomerOrders } from "@/entities/order";
import { useWishlistCount } from "@/entities/wishlist";
import { latestOrder } from "../model/home";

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
          <span className="block text-xs text-fg-muted">{meta}</span>
        </span>
        <ChevronRight
          className="size-4 shrink-0 flip-rtl text-fg-subtle transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

/** Signed-in customers: greeting, their latest order's status, wishlist and account shortcuts. */
export function WelcomeBack({ customer }: { customer: Customer }) {
  const { t, formatDate } = useI18n();
  const orders = useCustomerOrders(customer.id);
  const wishlist = useWishlistCount();
  const order = latestOrder(orders);

  return (
    <section
      aria-labelledby="home-welcome"
      className="animate-fade-up rounded-3xl border border-border bg-linear-to-br from-primary-soft via-surface to-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col gap-5">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar
            name={customer.name}
            initials={initials(customer.name)}
            size="lg"
            className="bg-primary text-primary-fg"
          />
          <div className="min-w-0">
            <h2 id="home-welcome" className="text-lg font-semibold text-fg sm:text-xl">
              {t("home.welcome.title", { name: firstName(customer.name) })}
            </h2>
            <p className="text-sm text-fg-muted">{t("home.welcome.subtitle")}</p>
          </div>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          <QuickLink
            to={order ? `/account/orders/${order.number}` : "/products"}
            icon={<Package aria-hidden="true" />}
            label={
              order
                ? t("home.welcome.orderTitle", { number: order.number })
                : t("home.welcome.noOrdersTitle")
            }
            meta={
              order
                ? `${t(`home.welcome.status.${order.status}`)} · ${formatDate(order.createdAt, "medium")}`
                : t("home.welcome.noOrders")
            }
          />
          <QuickLink
            to="/wishlist"
            icon={<Heart aria-hidden="true" />}
            label={t("home.welcome.wishlistTitle")}
            meta={t("home.welcome.wishlist", { count: wishlist })}
          />
          <QuickLink
            to="/account"
            icon={<UserRound aria-hidden="true" />}
            label={t("home.welcome.accountTitle")}
            meta={t("home.welcome.accountBody")}
          />
        </ul>
      </div>
    </section>
  );
}
