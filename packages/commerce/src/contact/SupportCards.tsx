import type { ReactNode } from "react";
import { Link } from "react-router";
import { BookOpen, Clock, Mail, Phone } from "lucide-react";
import { SUPPORT_EMAIL, SUPPORT_PHONE } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { Card } from "@nb/ui";
import { infoLinkClass, telHref } from "./links";

/** Icon, title and content card used in the contact sidebar. */
export function InfoCard({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="flex gap-4 p-5">
      <span
        className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg [&_svg]:size-5"
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0 text-sm">
        <h2 className="font-semibold text-fg">{title}</h2>
        <div className="mt-1 text-fg-muted">{children}</div>
      </div>
    </Card>
  );
}

/** Phone, email, opening hours, `children` (e.g. an account manager) and a link to the help center. */
export function SupportCards({ children }: { children?: ReactNode }) {
  const { t } = useI18n();
  const linkClass = infoLinkClass;
  return (
    <div className="flex flex-col gap-4">
      <InfoCard icon={<Phone />} title={t("contact.support.phoneTitle")}>
        <a href={telHref(SUPPORT_PHONE)} className={`${linkClass} tabular-nums`}>
          {SUPPORT_PHONE}
        </a>
        <p className="mt-0.5 text-xs text-fg-subtle">{t("contact.support.phoneHint")}</p>
      </InfoCard>
      <InfoCard icon={<Mail />} title={t("contact.support.emailTitle")}>
        <a href={`mailto:${SUPPORT_EMAIL}`} className={linkClass}>
          {SUPPORT_EMAIL}
        </a>
        <p className="mt-0.5 text-xs text-fg-subtle">{t("contact.support.emailHint")}</p>
      </InfoCard>
      <InfoCard icon={<Clock />} title={t("contact.support.hoursTitle")}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt>{t("contact.support.weekdays")}</dt>
          <dd className="text-end text-fg tabular-nums">{t("contact.support.weekdayHours")}</dd>
          <dt>{t("contact.support.saturday")}</dt>
          <dd className="text-end text-fg tabular-nums">{t("contact.support.saturdayHours")}</dd>
          <dt>{t("contact.support.sunday")}</dt>
          <dd className="text-end text-fg">{t("contact.support.closed")}</dd>
        </dl>
      </InfoCard>
      {children}
      <InfoCard icon={<BookOpen />} title={t("contact.support.helpTitle")}>
        <p>{t("contact.support.helpBody")}</p>
        <Link to="/help" className={`${linkClass} mt-1 inline-block`}>
          {t("contact.support.helpLink")}
        </Link>
      </InfoCard>
    </div>
  );
}
