import { Link } from "react-router";
import { Building2, Mail, MapPin, MessageSquareQuote, Phone, UserPlus } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { APP_NAME, SUPPORT_EMAIL, SUPPORT_PHONE } from "@nb/platform/config/env";
import { buttonVariants } from "@nb/ui";
import { Logo } from "@nb/commerce/shell";
import { categoryGroups } from "@/entities/product";
import { useCurrentUser } from "@/entities/user";

const YEAR = String(new Date().getFullYear());
const PHONE_HREF = `tel:${SUPPORT_PHONE.replace(/[^\d+]/g, "")}`;

/**
 * B2B call to action above the footer links: guests can open a trade account or talk to sales;
 * signed-in buyers are pointed at quotes for large orders.
 */
function TradeCta() {
  const { t } = useI18n();
  const user = useCurrentUser();
  return (
    <div className="border-b border-border bg-linear-to-r from-primary-soft/60 via-surface to-accent-soft/50">
      <div className="container-page flex flex-col gap-5 py-8 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span
            className="hidden size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-fg shadow-card sm:grid [&_svg]:size-5"
            aria-hidden="true"
          >
            <Building2 />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-fg">
              {user ? t("footer.ctaMemberTitle") : t("footer.ctaTitle")}
            </h2>
            <p className="mt-0.5 max-w-xl text-sm text-fg-muted">
              {user ? t("footer.ctaMemberBody") : t("footer.ctaBody")}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {user ? (
            <Link to="/account/quotes/new" className={buttonVariants({})}>
              <MessageSquareQuote aria-hidden="true" />
              {t("product.requestQuote")}
            </Link>
          ) : (
            <Link to="/register" className={buttonVariants({})}>
              <UserPlus aria-hidden="true" />
              {t("nav.register")}
            </Link>
          )}
          <Link to="/contact" className={buttonVariants({ variant: "secondary" })}>
            {t("footer.ctaSales")}
          </Link>
          <a
            href={PHONE_HREF}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-fg-muted transition-colors hover:text-fg"
          >
            <Phone className="size-4" aria-hidden="true" />
            <span dir="ltr">{SUPPORT_PHONE}</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  const { t } = useI18n();
  const column = "flex flex-col gap-2.5 text-sm";
  const link = "text-fg-muted transition-colors hover:text-fg";

  return (
    <footer className="mt-16 border-t border-border bg-surface pb-20 md:pb-0 print:hidden">
      <TradeCta />

      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Logo className="w-max" />
          <p className="max-w-sm text-sm font-medium text-fg">{t("brand.tagline")}</p>
          <p className="-mt-2 max-w-sm text-sm text-fg-muted">{t("footer.about")}</p>
          <ul className="flex flex-col gap-2 text-sm text-fg-muted">
            <li className="flex items-center gap-2">
              <Phone className="size-4" aria-hidden="true" />
              <a href={PHONE_HREF} className={link} dir="ltr">
                {SUPPORT_PHONE}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="size-4" aria-hidden="true" />
              <a href={`mailto:${SUPPORT_EMAIL}`} className={link}>
                {SUPPORT_EMAIL}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="size-4" aria-hidden="true" />
              <Link to="/contact#branches" className={link}>
                {t("footer.branches")}
              </Link>
            </li>
          </ul>
        </div>
        <div className={column}>
          <h2 className="font-semibold text-fg">{t("footer.shop")}</h2>
          {categoryGroups().map((group) => (
            <Link
              key={group.id}
              to={`/products?category=${group.categories.join(",")}`}
              className={link}
            >
              {t(`catalog.group.${group.id}` as "catalog.group.home")}
            </Link>
          ))}
          <Link to="/quick-order" className={link}>
            {t("nav.quickOrder")}
          </Link>
        </div>
        <div className={column}>
          <h2 className="font-semibold text-fg">{t("footer.account")}</h2>
          <Link to="/account" className={link}>
            {t("nav.dashboard")}
          </Link>
          <Link to="/account/orders" className={link}>
            {t("nav.orders")}
          </Link>
          <Link to="/account/quotes" className={link}>
            {t("nav.quotes")}
          </Link>
          <Link to="/account/invoices" className={link}>
            {t("nav.invoices")}
          </Link>
          <Link to="/account/lists" className={link}>
            {t("nav.lists")}
          </Link>
        </div>
        <div className={column}>
          <h2 className="font-semibold text-fg">{t("footer.support")}</h2>
          <Link to="/help" className={link}>
            {t("nav.help")}
          </Link>
          <Link to="/help?topic=shipping" className={link}>
            {t("footer.shippingReturns")}
          </Link>
          <Link to="/help?topic=payments" className={link}>
            {t("footer.paymentTerms")}
          </Link>
          <Link to="/contact" className={link}>
            {t("nav.contact")}
          </Link>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-fg-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>{t("footer.rights", { year: YEAR, app: APP_NAME })}</p>
          <p>{t("footer.madeWith")}</p>
        </div>
      </div>
    </footer>
  );
}
