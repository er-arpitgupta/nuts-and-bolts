import type { MessageKey } from "@nb/platform/i18n";
import { questionAnchor, questionKey, topicHref, type HelpEntry } from "@nb/commerce/help";
import type { OrderStatus } from "@/entities/order";
import { detectIntent, findAnswers, keywords } from "./language";

/**
 * Rule-based shop assistant: greetings, quick replies, answers from the help-centre FAQ, an order
 * tracking flow (order number + e-mail) and a simulated hand-off to the customer-care team, in
 * every storefront language (see ./language). Pure: the conversation store applies the replies.
 */

export const QUICK_REPLIES = ["track", "returns", "delivery", "giftcards", "human"] as const;
export type QuickReply = (typeof QUICK_REPLIES)[number];

type ChatValues = Record<string, string | number>;

export interface ChatLink {
  key: MessageKey;
  values?: ChatValues;
  to: string;
  /** Opens another site (carrier tracking) in a new tab. */
  external?: boolean;
}

export interface BotReply {
  from: "bot" | "system";
  /** Message key; for FAQ replies the answer key (rendered with the help values and links). */
  key: MessageKey;
  values?: ChatValues;
  kind?: "text" | "faq";
  /** FAQ replies: the question, shown as a heading. */
  title?: MessageKey;
  links?: ChatLink[];
  /** Offer the quick replies after this message. */
  quickReplies?: boolean;
}

export type FlowState =
  | { step: "idle" }
  | { step: "order_number"; attempts: number }
  | { step: "order_email"; number: string; attempts: number };

export const IDLE: FlowState = { step: "idle" };

/** What the assistant may tell about an order found by number and e-mail. */
export interface OrderInfo {
  number: string;
  status: OrderStatus;
  customerId: string | null;
  tracking: { carrier: string; number: string; url: string } | null;
  estimatedDelivery: string | null;
  storeName: string | null;
}

export interface BotContext {
  /** Translated help-centre questions and answers (see `buildHelpEntries`). */
  entries: readonly HelpEntry[];
  /** Order lookup by number and the e-mail used at checkout (null when they don't match). */
  findOrder(number: string, email: string): OrderInfo | null;
  /** Order lookup for the signed-in customer's own orders. */
  findOwnOrder(number: string): OrderInfo | null;
  /** The signed-in customer, if any. */
  customerId: string | null;
  phone: string;
  returnDays: number;
  formatDate(iso: string): string;
}

export type BotInput = { kind: "text"; text: string } | { kind: "quick"; id: QuickReply };

interface BotResponse {
  state: FlowState;
  replies: BotReply[];
  /** Messages that arrive a little later (the simulated hand-off). */
  later?: BotReply[];
}

const MAX_ATTEMPTS = 2;
const ORDER_NUMBER = /\b(ord-[a-z0-9]+(?:-[a-z0-9]+)*)\b/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/;

const faqReply = (topicId: string, questionId: string): BotReply => ({
  from: "bot",
  kind: "faq",
  key: questionKey(topicId, questionId, "a"),
  title: questionKey(topicId, questionId, "q"),
  links: [
    {
      key: "chat.helpLink",
      to: `${topicHref(topicId)}#${questionAnchor(topicId, questionId)}`,
    },
  ],
});

/** The FAQ answer behind each quick reply. */
const QUICK_FAQ: Record<Exclude<QuickReply, "track" | "human">, [string, string]> = {
  returns: ["returns", "start"],
  delivery: ["delivery", "times"],
  giftcards: ["gift-cards", "redeem"],
};

const text = (key: MessageKey, values?: ChatValues, extra: Partial<BotReply> = {}): BotReply => ({
  from: "bot",
  key,
  ...(values ? { values } : {}),
  ...extra,
});

/** Status, tracking, delivery estimate and a link to the order. */
function orderReplies(order: OrderInfo, context: BotContext): BotReply[] {
  const replies: BotReply[] = [
    text(`chat.track.status.${order.status}`, {
      number: order.number,
      days: context.returnDays,
      store: order.storeName ?? "",
    }),
  ];
  if (order.tracking && (order.status === "shipped" || order.status === "out_for_delivery"))
    replies.push(
      text(
        "chat.track.tracking",
        { carrier: order.tracking.carrier, tracking: order.tracking.number },
        {
          links: [
            {
              key: "chat.track.trackParcel",
              values: { carrier: order.tracking.carrier },
              to: order.tracking.url,
              external: true,
            },
          ],
        }
      )
    );
  if (
    order.estimatedDelivery &&
    (order.status === "confirmed" || order.status === "processing" || order.status === "shipped")
  )
    replies.push(text("chat.track.eta", { date: context.formatDate(order.estimatedDelivery) }));
  const own = context.customerId !== null && order.customerId === context.customerId;
  replies[replies.length - 1] = {
    ...replies[replies.length - 1]!,
    links: [
      ...(replies[replies.length - 1]!.links ?? []),
      {
        key: "chat.track.viewOrder",
        to: own ? `/account/orders/${order.number}` : "/order-status",
      },
    ],
    quickReplies: true,
  };
  return replies;
}

function startTracking(context: BotContext, raw = ""): BotResponse {
  const number = ORDER_NUMBER.exec(raw)?.[1]?.toUpperCase();
  if (number) return withNumber(number, context, 0);
  return {
    state: { step: "order_number", attempts: 0 },
    replies: [text(context.customerId ? "chat.track.askNumberSignedIn" : "chat.track.askNumber")],
  };
}

function withNumber(number: string, context: BotContext, attempts: number): BotResponse {
  const own = context.customerId ? context.findOwnOrder(number) : null;
  if (own) return { state: IDLE, replies: orderReplies(own, context) };
  return {
    state: { step: "order_email", number, attempts },
    replies: [text("chat.track.askEmail", { number })],
  };
}

const giveUp = (context: BotContext): BotResponse => ({
  state: IDLE,
  replies: [
    text(
      "chat.track.giveUp",
      { phone: context.phone },
      { links: [{ key: "chat.handoff.contact", to: "/contact" }], quickReplies: true }
    ),
  ],
});

function handoff(context: BotContext): BotResponse {
  return {
    state: IDLE,
    replies: [text("chat.handoff.queued", { position: 2, minutes: 4 })],
    later: [
      {
        from: "system",
        key: "chat.handoff.demo",
        values: { phone: context.phone },
        links: [{ key: "chat.handoff.contact", to: "/contact" }],
        quickReplies: true,
      },
    ],
  };
}

function answer(input: string, context: BotContext): BotResponse {
  const found = findAnswers(context.entries, input);
  if (!found.length)
    return { state: IDLE, replies: [text("chat.fallback", undefined, { quickReplies: true })] };
  return {
    state: IDLE,
    replies: [
      text("chat.faqIntro"),
      ...found.map((entry, index) => ({
        ...faqReply(entry.topicId, entry.questionId),
        quickReplies: index === found.length - 1,
      })),
    ],
  };
}

/** The assistant's next replies and conversation state for what the visitor said or picked. */
export function respond(input: BotInput, state: FlowState, context: BotContext): BotResponse {
  if (input.kind === "quick") {
    if (input.id === "track") return startTracking(context);
    if (input.id === "human") return handoff(context);
    const [topic, question] = QUICK_FAQ[input.id];
    return { state: IDLE, replies: [{ ...faqReply(topic, question), quickReplies: true }] };
  }

  const message = input.text.trim();
  const intent = detectIntent(message);
  // Small talk or a request for a person leaves the tracking flow.
  const leavesFlow =
    intent !== null && intent !== "track" && !EMAIL.test(message) && !ORDER_NUMBER.test(message);

  if (state.step === "order_number" && !leavesFlow) {
    const number = ORDER_NUMBER.exec(message)?.[1]?.toUpperCase();
    if (number) return withNumber(number, context, state.attempts);
    if (state.attempts + 1 >= MAX_ATTEMPTS) return giveUp(context);
    return {
      state: { step: "order_number", attempts: state.attempts + 1 },
      replies: [text("chat.track.badNumber")],
    };
  }

  if (state.step === "order_email" && !leavesFlow) {
    const email = EMAIL.exec(message)?.[0];
    if (!email) {
      if (state.attempts + 1 >= MAX_ATTEMPTS) return giveUp(context);
      return {
        state: { ...state, attempts: state.attempts + 1 },
        replies: [text("chat.track.badEmail")],
      };
    }
    const order = context.findOrder(state.number, email);
    if (order) return { state: IDLE, replies: orderReplies(order, context) };
    if (state.attempts + 1 >= MAX_ATTEMPTS) return giveUp(context);
    return {
      state: { step: "order_number", attempts: state.attempts + 1 },
      replies: [
        text("chat.track.notFound", { number: state.number }),
        text("chat.track.askNumber"),
      ],
    };
  }

  switch (intent) {
    case "human":
      return handoff(context);
    case "track":
      return startTracking(context, message);
    case "thanks":
      return { state: IDLE, replies: [text("chat.thanks", undefined, { quickReplies: true })] };
    case "bye":
      return { state: IDLE, replies: [text("chat.goodbye")] };
    case "greeting":
      if (keywords(message).length <= 1)
        return { state: IDLE, replies: [text("chat.greeting", undefined, { quickReplies: true })] };
  }
  if (ORDER_NUMBER.test(message)) return startTracking(context, message);
  return answer(message, context);
}

/** The first message of a conversation. */
export const greeting = (name: string | null): BotReply =>
  name
    ? text("chat.greetingNamed", { name }, { quickReplies: true })
    : text("chat.greeting", undefined, { quickReplies: true });
