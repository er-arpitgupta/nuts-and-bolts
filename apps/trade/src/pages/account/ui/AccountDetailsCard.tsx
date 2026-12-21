import { Link } from "react-router";
import { Building2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Card, CardBody, CardHeader, DescriptionList, Money } from "@nb/ui";
import { RoleBadge, can, type Company, type User } from "@/entities/user";

/** Read-only account facts: company, role, spending limit, membership and last sign-in. */
export function AccountDetailsCard({ user, company }: { user: User; company: Company | null }) {
  const { t, formatDate, formatDateTime, formatRelative } = useI18n();
  const items = [
    {
      term: t("account.profile.company"),
      details: (
        <span className="inline-flex items-center gap-1.5">
          <Building2 className="size-4 text-fg-subtle" aria-hidden="true" />
          {company?.name ?? t("common.na")}
        </span>
      ),
    },
    { term: t("account.profile.role"), details: <RoleBadge user={user} /> },
    {
      term: t("account.profile.spendingLimit"),
      details:
        user.orderLimit === null ? (
          <Badge tone="success">{t("account.profile.noLimit")}</Badge>
        ) : (
          <span>
            <Money value={user.orderLimit} className="font-semibold" />
            <span className="block text-xs font-normal text-fg-subtle">
              {t("account.profile.spendingLimitHint")}
            </span>
          </span>
        ),
    },
    { term: t("account.profile.memberSince"), details: formatDate(user.createdAt, "long") },
    {
      term: t("account.profile.lastSignIn"),
      details: user.lastLoginAt ? (
        <time dateTime={user.lastLoginAt} title={formatDateTime(user.lastLoginAt)}>
          {formatRelative(user.lastLoginAt)}
        </time>
      ) : (
        t("common.na")
      ),
    },
  ];

  return (
    <Card>
      <CardHeader
        title={t("account.profile.detailsTitle")}
        actions={
          can(user, "manageCompany") ? (
            <Link
              to="/account/company"
              className="text-sm font-medium text-primary hover:underline"
            >
              {t("account.profile.manageCompany")}
            </Link>
          ) : undefined
        }
      />
      <CardBody>
        <DescriptionList items={items} />
      </CardBody>
    </Card>
  );
}
