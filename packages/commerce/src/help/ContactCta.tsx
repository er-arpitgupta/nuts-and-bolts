import { Link } from "react-router";
import { Headset, Mail, MessageCircle, Phone } from "lucide-react";
import { SUPPORT_EMAIL, SUPPORT_PHONE } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { buttonVariants } from "@nb/ui";

export function ContactCta() {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="help-cta-title"
      className="mt-12 flex flex-col gap-6 rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8 md:flex-row md:items-center md:justify-between"
    >
      <div className="flex items-start gap-4">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-soft-fg"
          aria-hidden="true"
        >
          <Headset className="size-6" />
        </span>
        <div>
          <h2 id="help-cta-title" className="text-xl font-semibold tracking-tight text-fg">
            {t("help.cta.title")}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-fg-muted">{t("help.cta.body")}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/contact" className={buttonVariants({ variant: "primary" })}>
          <MessageCircle aria-hidden="true" />
          {t("help.cta.contact")}
        </Link>
        <a
          href={`tel:${SUPPORT_PHONE.replace(/[^\d+]/g, "")}`}
          className={buttonVariants({ variant: "secondary" })}
        >
          <Phone aria-hidden="true" />
          <span className="tabular-nums">{t("help.cta.call", { phone: SUPPORT_PHONE })}</span>
        </a>
        <a href={`mailto:${SUPPORT_EMAIL}`} className={buttonVariants({ variant: "ghost" })}>
          <Mail aria-hidden="true" />
          {t("help.cta.email")}
        </a>
      </div>
    </section>
  );
}
