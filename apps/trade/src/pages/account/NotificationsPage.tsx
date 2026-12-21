import { useMemo, useState, type ReactNode } from "react";
import { BellOff, CheckCheck, MailCheck, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { clampPage, paginate, totalPagesFor } from "@nb/platform/lib/pagination";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Pagination,
  SegmentedControl,
  toast,
} from "@nb/ui";
import { useNotificationStore, useNotifications } from "@/entities/notification";
import { useCurrentUser } from "@/entities/user";
import {
  filterNotifications,
  groupByDay,
  NOTIFICATION_FILTERS,
  type DayGroup,
  type NotificationFilter,
} from "./model/notifications";
import { currentTime } from "./model/time";
import { NotificationRow } from "./ui/NotificationRow";

const PAGE_SIZE = 15;
const SCHEMA = {
  filter: param.enum(NOTIFICATION_FILTERS, "all"),
  page: param.number(1, { min: 1 }),
};

export default function NotificationsPage() {
  const { t, formatDate, formatNumber } = useI18n();
  usePageMeta({ title: t("account.notifications.title"), noIndex: true });
  const user = useCurrentUser();
  const all = useNotifications(user?.id);
  const [query, setQuery] = useUrlState(SCHEMA, { persistKey: "notifications" });
  const [now] = useState(currentTime);
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => filterNotifications(all, query.filter), [all, query.filter]);
  const unreadCount = all.filter((item) => !item.readAt).length;
  const page = clampPage(query.page, totalPagesFor(filtered.length, PAGE_SIZE));
  const groups = useMemo(
    () => groupByDay(paginate(filtered, page, PAGE_SIZE), new Date(now)),
    [filtered, page, now]
  );
  if (!user) return null;

  const dayLabel = (group: DayGroup<unknown>) =>
    group.kind === "today"
      ? t("account.notifications.today")
      : group.kind === "yesterday"
        ? t("account.notifications.yesterday")
        : formatDate(group.date, "long");

  const filterOptions: Array<{ value: NotificationFilter; label: ReactNode }> = [
    {
      value: "all",
      label: (
        <>
          {t("notifications.all")}
          <Badge className="px-1.5 py-0 tabular-nums">{formatNumber(all.length)}</Badge>
        </>
      ),
    },
    {
      value: "unread",
      label: (
        <>
          {t("notifications.unread")}
          <Badge tone={unreadCount ? "primary" : "neutral"} className="px-1.5 py-0 tabular-nums">
            {formatNumber(unreadCount)}
          </Badge>
        </>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("account.notifications.title")}
        description={t("account.notifications.description")}
        actions={
          all.length > 0 && (
            <>
              <Button
                variant="secondary"
                disabled={unreadCount === 0}
                onClick={() => {
                  useNotificationStore.getState().markAllRead(user.id);
                  toast.success(t("account.notifications.allRead"));
                }}
                icon={<CheckCheck aria-hidden="true" />}
              >
                {t("notifications.markAllRead")}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setConfirmClear(true)}
                icon={<Trash2 aria-hidden="true" />}
                className="text-danger hover:bg-danger-soft hover:text-danger"
              >
                {t("notifications.clearAll")}
              </Button>
            </>
          )
        }
      />

      {all.length === 0 ? (
        <EmptyState
          icon={<BellOff />}
          title={t("notifications.empty")}
          description={t("notifications.emptyBody")}
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              label={t("account.notifications.filterLabel")}
              options={filterOptions}
              value={query.filter}
              onValueChange={(filter) => setQuery({ filter })}
            />
            <p className="text-sm text-fg-muted" aria-live="polite">
              {query.filter === "unread"
                ? t("account.notifications.unreadSummary", { count: filtered.length })
                : t("account.notifications.summary", { count: filtered.length })}
            </p>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              compact
              icon={<MailCheck />}
              title={t("account.notifications.noUnreadTitle")}
              description={t("account.notifications.noUnreadBody")}
              action={
                <Button variant="secondary" onClick={() => setQuery({ filter: "all" })}>
                  {t("account.notifications.showAll")}
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col gap-6">
              {groups.map((group) => (
                <section key={group.key} aria-labelledby={`day-${group.key}`}>
                  <h2
                    id={`day-${group.key}`}
                    className="mb-2 px-1 text-xs font-semibold tracking-wide text-fg-subtle uppercase"
                  >
                    {dayLabel(group)}
                  </h2>
                  <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
                    {group.items.map((notification) => (
                      <NotificationRow key={notification.id} notification={notification} />
                    ))}
                  </ul>
                </section>
              ))}
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={filtered.length}
                onPageChange={(next) => {
                  setQuery({ page: next });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          useNotificationStore.getState().clearAll(user.id);
          setConfirmClear(false);
          toast.success(t("account.notifications.cleared"));
        }}
        title={t("account.notifications.clearTitle")}
        description={t("account.notifications.clearBody", { count: all.length })}
        confirmLabel={t("notifications.clearAll")}
      />
    </>
  );
}
