import { create } from "zustand";

interface ChatLauncherState {
  open: boolean;
  /** The assistant wrote while the panel was closed. */
  unread: boolean;
  setOpen(open: boolean): void;
  markUnread(): void;
}

/**
 * Open state of the chat panel (not persisted). Lives outside the lazily loaded panel so the
 * launcher, and links such as "Start a chat" on the contact page, can open it.
 */
export const useChatLauncher = create<ChatLauncherState>((set) => ({
  open: false,
  unread: false,
  setOpen: (open) => set(open ? { open, unread: false } : { open }),
  markUnread: () => set((state) => (state.open ? state : { unread: true })),
}));

export const openChat = () => useChatLauncher.getState().setOpen(true);

/** Element id of the chat panel (the launcher's `aria-controls`). */
export const CHAT_PANEL_ID = "chat-panel";
