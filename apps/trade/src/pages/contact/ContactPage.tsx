import { UserRound } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { ContactCenter, InfoCard, infoLinkClass, telHref } from "@nb/commerce/contact";
import { useCurrentCompany, useCurrentUser } from "@/entities/user";

/** Reasons a trade customer gets in touch (labels: `contact.topic.<topic>`). */
const CONTACT_TOPICS = ["order", "quote", "account", "billing", "product", "other"] as const;

function AccountManagerCard() {
  const { t } = useI18n();
  const manager = useCurrentCompany()?.accountManager;
  if (!manager) return null;
  return (
    <InfoCard icon={<UserRound />} title={t("contact.support.managerTitle")}>
      <p className="font-medium text-fg">{manager.name}</p>
      <p>
        <a href={`mailto:${manager.email}`} className={infoLinkClass}>
          {manager.email}
        </a>
      </p>
      <p>
        <a href={telHref(manager.phone)} className={`${infoLinkClass} tabular-nums`}>
          {manager.phone}
        </a>
      </p>
    </InfoCard>
  );
}

export default function ContactPage() {
  const user = useCurrentUser();
  const company = useCurrentCompany();
  return (
    <ContactCenter
      topics={CONTACT_TOPICS}
      defaults={{ name: user?.name, email: user?.email, company: company?.name }}
      supportExtra={<AccountManagerCard />}
      preferredBranchId={user?.preferredBranchId}
    />
  );
}
