import { Headset, Mail, Phone } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Avatar, Card, CardBody, CardHeader, buttonVariants } from "@nb/ui";
import { initials, type Company } from "@/entities/user";

/** The store's account manager for this company, with email and phone links. */
export function CompanyManagerCard({ manager }: { manager: Company["accountManager"] }) {
  const { t } = useI18n();
  const tel = manager.phone.replace(/[^\d+]/g, "");
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Headset className="size-4 text-fg-subtle" aria-hidden="true" />
            {t("company.manager.title")}
          </span>
        }
        description={t("company.manager.description")}
      />
      <CardBody className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar name={manager.name} initials={initials(manager.name)} size="lg" />
          <div className="min-w-0">
            <p className="font-semibold text-fg">{manager.name}</p>
            <a
              href={`mailto:${manager.email}`}
              className="block truncate text-sm text-primary hover:underline"
            >
              {manager.email}
            </a>
            <a
              href={`tel:${tel}`}
              className="block text-sm text-fg-muted tabular-nums hover:text-fg hover:underline"
            >
              {manager.phone}
            </a>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={`mailto:${manager.email}`}
            className={buttonVariants({ variant: "secondary", size: "sm" })}
            aria-label={t("company.manager.email", { name: manager.name })}
          >
            <Mail aria-hidden="true" />
            {t("common.email")}
          </a>
          <a
            href={`tel:${tel}`}
            className={buttonVariants({ variant: "secondary", size: "sm" })}
            aria-label={t("company.manager.call", { name: manager.name })}
          >
            <Phone aria-hidden="true" />
            {t("common.phone")}
          </a>
        </div>
      </CardBody>
    </Card>
  );
}
