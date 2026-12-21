import { Link } from "react-router";
import {
  Ban,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Hourglass,
  MessageSquareQuote,
  PackageCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button, toast } from "@nb/ui";
import {
  useNotificationStore,
  useNotificationText,
  type AppNotification,
  type NotificationType,
} from "@/entities/notification";

const TYPE_STYLE: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  welcome: { icon: Sparkles, tone: "bg-accent-soft text-accent-soft-fg" },
  order_placed: { icon: ShoppingBag, tone: "bg-primary-soft text-primary-soft-fg" },
  order_pending_approval: { icon: Hourglass, tone: "bg-warning-soft text-warning" },
  approval_requested: { icon: ClipboardCheck, tone: "bg-warning-soft text-warning" },
  order_approved: { icon: CheckCircle2, tone: "bg-success-soft text-success" },
  order_rejected: { icon: XCircle, tone: "bg-danger-soft text-danger" },
  order_shipped: { icon: Truck, tone: "bg-info-soft text-info" },
  order_delivered: { icon: PackageCheck, tone: "bg-success-soft text-success" },
  order_cancelled: { icon: Ban, tone: "bg-surface-2 text-fg-muted" },
  quote_requested: { icon: MessageSquareQuote, tone: "bg-primary-soft text-primary-soft-fg" },
  quote_responded: { icon: MessageSquareQuote, tone: "bg-info-soft text-info" },
  quote_accepted: { icon: CheckCircle2, tone: "bg-success-soft text-success" },
  quote_declined: { icon: XCircle, tone: "bg-danger-soft text-danger" },
  invoice_issued: { icon: FileText, tone: "bg-primary-soft text-primary-soft-fg" },
  invoice_paid: { icon: CheckCircle2, tone: "bg-success-soft text-success" },
  application_submitted: { icon: Building2, tone: "bg-accent-soft text-accent-soft-fg" },
};

/** One notification: the title opens its link (marking it read); actions mark read or delete. */
export function NotificationRow({ notification }: { notification: AppNotification }) {
  const { t, formatRelative, formatDateTime } = useI18n();
  const text = useNotificationText();
  const { title, body } = text(notification);
  const unread = !notification.readAt;
  const style = TYPE_STYLE[notification.type as NotificationType] ?? {
    icon: Bell,
    tone: "bg-surface-2 text-fg-muted",
  };
  const Icon = style.icon;
  const markRead = () => useNotificationStore.getState().markRead(notification.id);
  const remove = () => {
    const removed = notification;
    useNotificationStore.getState().remove(removed.id);
    toast.info(t("account.notifications.deleted"), {
      action: {
        label: t("account.notifications.undo"),
        onClick: () =>
          useNotificationStore.setState((state) =>
            state.notifications.some((item) => item.id === removed.id)
              ? state
              : { notifications: [removed, ...state.notifications] }
          ),
      },
    });
  };

  return (
    <li
      className={cn(
        "group relative flex animate-fade-in gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2/60 sm:px-5",
        unread && "bg-primary-soft/25"
      )}
    >
      <span
        className={cn("relative grid size-10 shrink-0 place-items-center rounded-xl", style.tone)}
        aria-hidden="true"
      >
        <Icon className="size-5" />
        {unread && (
          <span className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full bg-primary ring-2 ring-surface" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm text-fg", unread ? "font-semibold" : "font-medium")}>
          {notification.link ? (
            <Link
              to={notification.link}
              onClick={markRead}
              className="rounded after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:rounded-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {title}
            </Link>
          ) : (
            title
          )}
          {unread && <span className="sr-only"> ({t("notifications.unread")})</span>}
        </p>
        <p className="mt-0.5 text-sm text-fg-muted">{body}</p>
        <time
          dateTime={notification.createdAt}
          title={formatDateTime(notification.createdAt)}
          className="mt-1 block text-xs text-fg-subtle"
        >
          {formatRelative(notification.createdAt)}
        </time>
      </div>
      <div className="relative z-10 flex shrink-0 items-start gap-0.5">
        {unread && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={markRead}
            aria-label={t("notifications.markRead")}
            title={t("notifications.markRead")}
          >
            <Check aria-hidden="true" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={remove}
          aria-label={t("notifications.delete")}
          title={t("notifications.delete")}
          className="hover:bg-danger-soft hover:text-danger"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
