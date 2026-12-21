import { useShallow } from "zustand/react/shallow";
import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";

/**
 * Stored without text: the title and body are translated at display time from
 * `notifications.<type>.title|body` with `params`, so they follow the user's language. Each app
 * defines its own types (and their strings).
 */
export interface AppNotification {
  id: string;
  userId: string;
  type: string;
  params: Record<string, string | number>;
  link: string | null;
  createdAt: string;
  readAt: string | null;
}

const MAX_PER_USER = 100;

interface NotificationState {
  notifications: AppNotification[];
  markRead(id: string): void;
  markAllRead(userId: string): void;
  remove(id: string): void;
  clearAll(userId: string): void;
}

export const useNotificationStore = createPersistedStore<NotificationState>(
  { name: "notifications", partialize: ({ notifications }) => ({ notifications }) },
  (set) => ({
    notifications: [],
    markRead: (id) =>
      set((state) => ({
        notifications: state.notifications.map((item) =>
          item.id === id && !item.readAt ? { ...item, readAt: new Date().toISOString() } : item
        ),
      })),
    markAllRead: (userId) =>
      set((state) => ({
        notifications: state.notifications.map((item) =>
          item.userId === userId && !item.readAt
            ? { ...item, readAt: new Date().toISOString() }
            : item
        ),
      })),
    remove: (id) =>
      set((state) => ({ notifications: state.notifications.filter((item) => item.id !== id) })),
    clearAll: (userId) =>
      set((state) => ({
        notifications: state.notifications.filter((item) => item.userId !== userId),
      })),
  })
);

/** Sends one notification to each user (deduplicated), keeping the newest MAX_PER_USER per user. */
export function notify(
  userIds: Array<string | null | undefined>,
  type: string,
  params: Record<string, string | number> = {},
  link: string | null = null,
  now: Date = new Date()
): void {
  const recipients = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
  if (!recipients.length) return;
  const created = recipients.map((userId) => ({
    id: createId("ntf"),
    userId,
    type,
    params,
    link,
    createdAt: now.toISOString(),
    readAt: null,
  }));
  useNotificationStore.setState((state) => {
    const all = [...created, ...state.notifications];
    const perUser = new Map<string, number>();
    return {
      notifications: all.filter((item) => {
        const count = (perUser.get(item.userId) ?? 0) + 1;
        perUser.set(item.userId, count);
        return count <= MAX_PER_USER;
      }),
    };
  });
}

/** The user's notifications, newest first. */
export function useNotifications(userId: string | null | undefined): AppNotification[] {
  return useNotificationStore(
    useShallow((state) =>
      userId ? state.notifications.filter((item) => item.userId === userId) : []
    )
  );
}

export function useUnreadCount(userId: string | null | undefined): number {
  return useNotificationStore((state) =>
    userId ? state.notifications.filter((item) => item.userId === userId && !item.readAt).length : 0
  );
}
