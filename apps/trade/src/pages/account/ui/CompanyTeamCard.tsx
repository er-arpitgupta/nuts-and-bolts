import { Link } from "react-router";
import { ArrowRight, Users } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Card, CardHeader } from "@nb/ui";
import { RoleBadge, UserAvatar, type User } from "@/entities/user";

/** Everyone in the company with their role and spending limit. */
export function CompanyTeamCard({
  members,
  currentUserId,
  canManage,
}: {
  members: User[];
  currentUserId: string;
  canManage: boolean;
}) {
  const { t, formatMoney } = useI18n();
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Users className="size-4 text-fg-subtle" aria-hidden="true" />
            {t("company.team.title")}
          </span>
        }
        description={t("company.team.count", { count: members.length })}
        actions={
          canManage && (
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              {t("company.team.manage")}
              <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
            </Link>
          )
        }
      />
      <ul className="mt-3 divide-y divide-border border-t border-border">
        {members.map((member) => (
          <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
            <UserAvatar user={member} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-fg">
                <span className="truncate">{member.name}</span>
                {member.id === currentUserId && (
                  <Badge tone="primary">{t("company.team.you")}</Badge>
                )}
                {!member.isActive && <Badge tone="neutral">{t("company.team.inactive")}</Badge>}
              </p>
              <p className="truncate text-xs text-fg-subtle">{member.jobTitle || member.email}</p>
            </div>
            <div className="flex flex-col items-end gap-1 text-end">
              <RoleBadge user={member} />
              <span className="text-xs text-fg-muted tabular-nums">
                {member.orderLimit === null
                  ? t("company.team.noLimit")
                  : t("company.team.limit", { amount: formatMoney(member.orderLimit) })}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
