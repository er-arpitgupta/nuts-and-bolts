import { Link } from "react-router";
import { Headphones, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { SUPPORT_EMAIL, SUPPORT_PHONE } from "@nb/platform/config/env";
import { LogoMark } from "@nb/commerce/shell";
import { useConsentStore } from "@/entities/consent";
import { NewsletterSignup } from "@/features/newsletter/NewsletterSignup";

const PAYMENT_MARKS = ["Visa", "Mastercard", "Amex", "PayPal", "Apple Pay", "Google Pay", "Klarna"];

const linkClass = "text-sm text-fg-muted transition-colors hover:text-fg";

export function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();
  const trust = [
    { icon: Truck, label: t("shell.trust.delivery") },
    { icon: RotateCcw, label: t("shell.trust.returns") },
    { icon: ShieldCheck, label: t("shell.trust.secure") },
    { icon: Headphones, label: t("shell.trust.support") },
  ];
  const columns = [
    {
      title: t("shell.footer.shop"),
      links: [
        { to: "/products", label: t("shell.allProducts") },
        { to: "/deals", label: t("shell.deals") },
        { to: "/new", label: t("shell.new") },
        { to: "/bestsellers", label: t("shell.bestsellers") },
        { to: "/gift-cards", label: t("shell.giftCards") },
      ],
    },
    {
      title: t("shell.footer.service"),
      links: [
        { to: "/help", label: t("shell.help") },
        { to: "/order-status", label: t("shell.trackOrder") },
        { to: "/policies/shipping", label: t("shell.footer.delivery") },
        { to: "/policies/returns", label: t("shell.footer.returnsPolicy") },
        { to: "/stores", label: t("shell.stores") },
        { to: "/contact", label: t("shell.contact") },
      ],
    },
    {
      title: t("shell.footer.discover"),
      links: [
        { to: "/blog", label: t("shell.journal") },
        { to: "/lookbook", label: t("shell.lookbook") },
        { to: "/account/loyalty", label: t("shell.rewards") },
        { to: "/registry", label: t("shell.registry") },
      ],
    },
    {
      title: t("shell.footer.legal"),
      links: [
        { to: "/policies/privacy", label: t("shell.footer.privacy") },
        { to: "/policies/terms", label: t("shell.footer.terms") },
        { to: "/policies/cookies", label: t("shell.footer.cookies") },
      ],
    },
  ];

  return (
    <footer className="mt-20 border-t border-border bg-surface pb-16 md:pb-0 print:hidden">
      <ul className="container-page grid grid-cols-2 gap-4 border-b border-border py-6 lg:grid-cols-4">
        {trust.map((item) => (
          <li key={item.label} className="flex items-center gap-3 text-sm font-medium text-fg">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg">
              <item.icon className="size-5" aria-hidden="true" />
            </span>
            {item.label}
          </li>
        ))}
      </ul>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div className="flex flex-col gap-5">
          <Link
            to="/"
            className="flex w-max items-center gap-2 rounded-lg text-lg font-bold tracking-tight"
          >
            <LogoMark />
            <span>
              Nuts <span className="text-accent">&amp;</span> Bolts
            </span>
          </Link>
          <p className="text-sm text-fg-muted">{t("shell.footer.description")}</p>
          <NewsletterSignup />
          <p className="text-sm text-fg-muted">
            <a
              href={`tel:${SUPPORT_PHONE.replace(/[^\d+]/g, "")}`}
              className="font-medium text-fg tabular-nums hover:text-primary"
            >
              {SUPPORT_PHONE}
            </a>
            {" · "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-fg hover:text-primary">
              {SUPPORT_EMAIL}
            </a>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="mb-3 text-sm font-semibold text-fg">{column.title}</h2>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
                {column.title === t("shell.footer.legal") && (
                  <li>
                    <button
                      type="button"
                      onClick={() => useConsentStore.getState().reset()}
                      className={`${linkClass} cursor-pointer text-start`}
                    >
                      {t("shell.footer.cookieSettings")}
                    </button>
                  </li>
                )}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-4 py-6 text-xs text-fg-subtle md:flex-row md:items-center md:justify-between">
          <p>{t("shell.footer.copyright", { year })}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="me-1">{t("shell.footer.payWith")}</span>
            {PAYMENT_MARKS.map((mark) => (
              <span
                key={mark}
                className="rounded-md border border-border bg-surface-2 px-2 py-0.5 font-semibold text-fg-muted"
              >
                {mark}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
