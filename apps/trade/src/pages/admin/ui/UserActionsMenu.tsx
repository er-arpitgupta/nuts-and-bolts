import { KeyRound, MoreHorizontal, Pencil, UserCheck, UserX } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, MenuItem, MenuSeparator, Popover } from "@nb/ui";
import type { User } from "@/entities/user";

/** Row actions for a user; the trigger is disabled when the actor may not manage them. */
export function UserActionsMenu({
  user,
  canManage,
  onEdit,
  onResetPassword,
  onToggleActive,
}: {
  user: User;
  canManage: boolean;
  onEdit: () => void;
  onResetPassword: () => void;
  onToggleActive: () => void;
}) {
  const { t } = useI18n();
  const label = t("admin.users.actionsFor", { name: user.name });
  if (!canManage) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        disabled
        aria-label={label}
        title={t("admin.users.cannotManage")}
      >
        <MoreHorizontal aria-hidden="true" />
      </Button>
    );
  }
  return (
    <Popover
      role="menu"
      label={label}
      trigger={(props) => (
        <Button {...props} variant="ghost" size="icon-sm" aria-label={label}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      )}
    >
      {(close) => {
        const select = (action: () => void) => () => {
          close();
          action();
        };
        return (
          <>
            <MenuItem icon={<Pencil aria-hidden="true" />} onSelect={select(onEdit)}>
              {t("admin.users.edit")}
            </MenuItem>
            <MenuItem icon={<KeyRound aria-hidden="true" />} onSelect={select(onResetPassword)}>
              {t("admin.users.resetPassword")}
            </MenuItem>
            <MenuSeparator />
            {user.isActive ? (
              <MenuItem
                danger
                icon={<UserX aria-hidden="true" />}
                onSelect={select(onToggleActive)}
              >
                {t("admin.users.deactivate")}
              </MenuItem>
            ) : (
              <MenuItem icon={<UserCheck aria-hidden="true" />} onSelect={select(onToggleActive)}>
                {t("admin.users.activate")}
              </MenuItem>
            )}
          </>
        );
      }}
    </Popover>
  );
}
