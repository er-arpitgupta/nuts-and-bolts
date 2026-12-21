import { createId } from "@nb/platform/lib/id";
import { createPersistedStore } from "@nb/platform/lib/persisted-store";
import { useChatLauncher } from "../launcher";
import {
  greeting,
  IDLE,
  respond,
  type BotContext,
  type BotInput,
  type BotReply,
  type FlowState,
} from "./bot";

/** Messages kept per device (oldest dropped first). */
export const MAX_MESSAGES = 80;
/** How long the assistant "types" before its reply appears. */
export const TYPING_MS = 700;
/** Delay before the simulated hand-off notice. */
export const LATER_MS = 4000;

export type ChatMessage =
  { id: string; at: string; from: "user"; text: string } | ({ id: string; at: string } & BotReply);

interface ChatState {
  messages: ChatMessage[];
  flow: FlowState;
  /** The assistant is preparing a reply (not persisted). */
  typing: boolean;
  /** Greets the visitor when the conversation is empty. */
  start(name: string | null): void;
  /** The visitor's message (or quick reply, with its label as `shown`) and the assistant's answer. */
  send(input: BotInput, shown: string, context: BotContext): void;
  /** Starts over with a fresh greeting. */
  clear(name: string | null): void;
}

const timers = new Set<ReturnType<typeof setTimeout>>();
function schedule(ms: number, run: () => void) {
  const timer = setTimeout(() => {
    timers.delete(timer);
    run();
  }, ms);
  timers.add(timer);
}

const stamp = (reply: BotReply): ChatMessage => ({
  ...reply,
  id: createId("msg"),
  at: new Date().toISOString(),
});

const trim = (messages: ChatMessage[]) => messages.slice(-MAX_MESSAGES);

/** The chat conversation of this device, persisted so it survives navigation and reloads. */
export const useChatStore = createPersistedStore<ChatState>(
  { name: "chat", partialize: ({ messages, flow }) => ({ messages, flow }) },
  (set, get) => {
    const append = (replies: readonly BotReply[]) => {
      set((state) => ({ messages: trim([...state.messages, ...replies.map(stamp)]) }));
      useChatLauncher.getState().markUnread();
    };
    return {
      messages: [],
      flow: IDLE,
      typing: false,
      start: (name) => {
        if (!get().messages.length) set({ messages: [stamp(greeting(name))], flow: IDLE });
      },
      send: (input, shown, context) => {
        const { state, replies, later } = respond(input, get().flow, context);
        set((current) => ({
          messages: trim([
            ...current.messages,
            { id: createId("msg"), at: new Date().toISOString(), from: "user", text: shown },
          ]),
          flow: state,
          typing: true,
        }));
        schedule(TYPING_MS, () => {
          set({ typing: false });
          append(replies);
          if (later?.length) schedule(LATER_MS, () => append(later));
        });
      },
      clear: (name) => {
        timers.forEach(clearTimeout);
        timers.clear();
        set({ messages: [stamp(greeting(name))], flow: IDLE, typing: false });
      },
    };
  }
);
