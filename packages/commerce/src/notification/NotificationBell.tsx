import { Link, useNavigate } from "react-router";
import { Bell, CheckCheck } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button, Popover } from "@nb/ui";
import {
  useNotificationStore,
  useNotifications,
  useUnreadCount,
  type AppNotification,
} from "./store";
import { useNotificationText } from "./useNotificationText";
import { useCommerceSession } from "../config";

export function NotificationItem({
  notification,
  onOpen,
  className,
}: {
  notification: AppNotification;
  onOpen?: () => void;
  className?: string;
}) {
  const { formatRelative } = useI18n();
  const text = useNotificationText();
  const navigate = useNavigate();
  const { title, body } = text(notification);
  const unread = !notification.readAt;
  return (
    <button
      type="button"
      onClick={() => {
        useNotificationStore.getState().markRead(notification.id);
        onOpen?.();
        if (notification.link) void navigate(notification.link);
      }}
      className={cn(
        "flex w-full cursor-pointer gap-3 rounded-lg px-3 py-2.5 text-start transition-colors hover:bg-surface-2",
        className
      )}
    >
      <span
        className={cn(
          "mt-1.5 size-2 shrink-0 rounded-full",
          unread ? "bg-primary" : "bg-transparent"
        )}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm text-fg", unread && "font-semibold")}>{title}</span>
        <span className="mt-0.5 line-clamp-2 block text-xs text-fg-muted">{body}</span>
        <time
          dateTime={notification.createdAt}
          className="mt-1 block text-[0.6875rem] text-fg-subtle"
        >
          {formatRelative(notification.createdAt)}
        </time>
      </span>
    </button>
  );
}

/** Header bell with unread badge and the latest notifications. */
export function NotificationBell() {
  const { t } = useI18n();
  const { userId } = useCommerceSession();
  const notifications = useNotifications(userId);
  const unread = useUnreadCount(userId);
  if (!userId) return null;
  const latest = notifications.slice(0, 6);

  return (
    <Popover
      label={t("notifications.title")}
      panelClassName="w-[min(24rem,calc(100vw-2rem))] p-0"
      trigger={(props) => (
        <Button
          {...props}
          variant="ghost"
          size="icon"
          aria-label={t("notifications.open", { count: unread })}
          className="relative"
        >
          <Bell className={cn(unread > 0 && "animate-wiggle")} aria-hidden="true" />
          {unread > 0 && (
            <span className="absolute end-1 top-1 grid h-4 min-w-4 animate-pop place-items-center rounded-full bg-danger px-1 text-[0.625rem] font-bold text-white tabular-nums">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      )}
    >
      {(close) => (
        <div className="flex max-h-[min(80dvh,32rem)] flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">{t("notifications.title")}</h2>
            {unread > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => useNotificationStore.getState().markAllRead(userId)}
                icon={<CheckCheck aria-hidden="true" />}
              >
                {t("notifications.markAllRead")}
              </Button>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
            {latest.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-medium text-fg">{t("notifications.empty")}</p>
                <p className="mt-1 text-xs text-fg-muted">{t("notifications.emptyBody")}</p>
              </div>
            ) : (
              latest.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onOpen={close}
                />
              ))
            )}
          </div>
          <Link
            to="/account/notifications"
            onClick={close}
            className="border-t border-border px-4 py-3 text-center text-sm font-medium text-primary hover:bg-surface-2"
          >
            {t("notifications.viewAll")}
          </Link>
        </div>
      )}
    </Popover>
  );
}
