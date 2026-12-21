import { useState } from "react";
import { BellOff, CheckCheck, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { NotificationItem } from "@nb/commerce/notification";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SegmentedControl,
  Switch,
  toast,
} from "@nb/ui";
import {
  useCurrentCustomer,
  useCustomersStore,
  type MarketingPreferences,
} from "@/entities/customer";
import {
  useNotificationStore,
  useNotificationText,
  useNotifications,
} from "@/entities/notification";

const FILTERS = ["all", "unread", "read"] as const;
type Filter = (typeof FILTERS)[number];

function CommunicationPreferences() {
  const { t } = useI18n();
  const customer = useCurrentCustomer()!;
  const setChannel = (channel: keyof MarketingPreferences, value: boolean) => {
    useCustomersStore.getState().update(customer.id, (current) => ({
      ...current,
      marketing: { ...current.marketing, [channel]: value },
    }));
    toast.success(t("account.comms.saved"));
  };
  return (
    <Card className="mt-8">
      <CardHeader title={t("account.comms.title")} description={t("account.comms.description")} />
      <CardBody className="flex flex-col gap-5">
        <Switch
          checked
          disabled
          onCheckedChange={() => undefined}
          label={t("account.comms.orders")}
          description={t("account.comms.ordersHint")}
        />
        {(["email", "sms", "push"] as const).map((channel) => (
          <Switch
            key={channel}
            checked={customer.marketing[channel]}
            onCheckedChange={(value) => setChannel(channel, value)}
            label={t(`account.comms.${channel}`)}
            description={t(`account.comms.${channel}Hint`)}
          />
        ))}
      </CardBody>
    </Card>
  );
}

export default function NotificationsPage() {
  const { t } = useI18n();
  usePageMeta({ title: t("account.notifications.title"), noIndex: true });
  const customer = useCurrentCustomer()!;
  const notifications = useNotifications(customer.id);
  const text = useNotificationText();
  const [query, setQuery] = useUrlState({ show: param.enum(FILTERS, "all") });
  const [confirmClear, setConfirmClear] = useState(false);
  const unread = notifications.filter((item) => !item.readAt).length;
  const shown = notifications.filter((item) =>
    query.show === "unread" ? !item.readAt : query.show === "read" ? Boolean(item.readAt) : true
  );
  const store = useNotificationStore.getState;

  return (
    <>
      <PageHeader
        title={t("account.notifications.title")}
        description={t("account.notifications.description")}
        actions={
          <>
            {unread > 0 && (
              <Button
                variant="secondary"
                icon={<CheckCheck aria-hidden="true" />}
                onClick={() => store().markAllRead(customer.id)}
              >
                {t("notifications.markAllRead")}
              </Button>
            )}
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                icon={<Trash2 aria-hidden="true" />}
                onClick={() => setConfirmClear(true)}
              >
                {t("account.notifications.deleteAll")}
              </Button>
            )}
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<Filter>
          label={t("account.notifications.filter")}
          value={query.show}
          onValueChange={(show) => setQuery({ show })}
          options={FILTERS.map((value) => ({ value, label: t(`account.notifications.${value}`) }))}
        />
        <p className="text-sm text-fg-muted" aria-live="polite">
          {t("account.notifications.count", { count: shown.length })}
        </p>
      </div>
      {shown.length === 0 ? (
        <EmptyState
          compact
          icon={<BellOff />}
          title={
            query.show === "unread" ? t("account.notifications.noUnread") : t("notifications.empty")
          }
          description={t("notifications.emptyBody")}
        />
      ) : (
        <Card>
          <ul className="divide-y divide-border p-1.5">
            {shown.map((notification) => {
              const { title } = text(notification);
              return (
                <li key={notification.id} className="flex items-start gap-1">
                  <NotificationItem notification={notification} className="flex-1" />
                  <div className="flex shrink-0 flex-col gap-1 p-1.5">
                    {!notification.readAt && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => store().markRead(notification.id)}
                        aria-label={t("account.notifications.markReadNamed", { title })}
                        title={t("account.notifications.markRead")}
                      >
                        <CheckCheck aria-hidden="true" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => {
                        store().remove(notification.id);
                        toast.info(t("account.notifications.deleted"));
                      }}
                      aria-label={t("account.notifications.deleteNamed", { title })}
                      title={t("common.delete")}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <CommunicationPreferences />
      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          store().clearAll(customer.id);
          setConfirmClear(false);
        }}
        title={t("account.notifications.deleteAllTitle")}
        description={t("account.notifications.deleteAllBody")}
        confirmLabel={t("account.notifications.deleteAll")}
      />
    </>
  );
}
