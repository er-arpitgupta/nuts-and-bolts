import { useI18n } from "@nb/platform/i18n";
import { Avatar, Badge } from "@nb/ui";
import { initials } from "@nb/commerce/account";
import type { User } from "../model/types";

export function RoleBadge({ user }: { user: Pick<User, "role" | "isSuperAdmin"> }) {
  const { t } = useI18n();
  if (user.isSuperAdmin) return <Badge tone="accent">{t("account.role.superAdmin")}</Badge>;
  const tone = user.role === "admin" ? "primary" : user.role === "approver" ? "info" : "neutral";
  return <Badge tone={tone}>{t(`account.role.${user.role}`)}</Badge>;
}

export function UserAvatar({
  user,
  size = "md",
}: {
  user: Pick<User, "name">;
  size?: "sm" | "md" | "lg";
}) {
  return <Avatar name={user.name} initials={initials(user.name)} size={size} />;
}
