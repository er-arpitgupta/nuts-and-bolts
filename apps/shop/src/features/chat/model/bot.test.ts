import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HelpEntry } from "@nb/commerce/help";
import { useChatLauncher } from "../launcher";
import { IDLE, greeting, respond, type BotContext, type FlowState, type OrderInfo } from "./bot";
import { detectIntent, findAnswers, keywords } from "./language";
import { LATER_MS, MAX_MESSAGES, TYPING_MS, useChatStore } from "./store";

const entries: HelpEntry[] = [
  {
    topicId: "delivery",
    questionId: "times",
    question: "When will my order arrive?",
    answer: "Orders placed before 2 pm usually ship the same day.",
  },
  {
    topicId: "returns",
    questionId: "start",
    question: "How do I start a return?",
    answer: "Go to <returns>Returns</returns> in your account.",
  },
  {
    topicId: "orders",
    questionId: "cancel",
    question: "How do I cancel an order?",
    answer: "Cancel it from the order page until it ships.",
  },
];

const shipped: OrderInfo = {
  number: "ORD-SEED-1003",
  status: "shipped",
  customerId: "cus_emma",
  tracking: { carrier: "UPS", number: "1Z999", url: "https://ups.test/1Z999" },
  estimatedDelivery: "2026-12-18T10:00:00.000Z",
  storeName: null,
};

const context = (fields: Partial<BotContext> = {}): BotContext => ({
  entries,
  findOrder: (number, email) =>
    number === shipped.number && email.toLowerCase() === "emma@example.com" ? shipped : null,
  findOwnOrder: () => null,
  customerId: null,
  phone: "+1 (800) 555-0199",
  returnDays: 30,
  formatDate: () => "Dec 18, 2026",
  ...fields,
});

const say = (message: string, state: FlowState = IDLE, ctx = context()) =>
  respond({ kind: "text", text: message }, state, ctx);

describe("chat intents and answers", () => {
  it("recognises scripted intents", () => {
    expect(detectIntent("Hello!")).toBe("greeting");
    expect(detectIntent("Where is my parcel?")).toBe("track");
    expect(detectIntent("Can I talk to a person")).toBe("human");
    expect(detectIntent("thanks a lot")).toBe("thanks");
    expect(detectIntent("bye")).toBe("bye");
    expect(detectIntent("Do you sell sofas?")).toBeNull();
  });

  it("searches the help centre by keywords", () => {
    expect(keywords("How do I cancel an order?")).toEqual(["cancel", "order"]);
    expect(findAnswers(entries, "cancel my order").map((entry) => entry.questionId)).toEqual([
      "cancel",
    ]);
    expect(findAnswers(entries, "return the parcel").map((entry) => entry.questionId)).toEqual([
      "start",
    ]);
    expect(findAnswers(entries, "a i")).toEqual([]);
  });

  it("recognises intents typed in other languages, but not look-alike words", () => {
    expect(detectIntent("Je voudrais parler à un conseiller")).toBe("human");
    expect(detectIntent("Wo ist meine Bestellung?")).toBe("track");
    expect(detectIntent("SİPARİŞİM NEREDE")).toBe("track");
    expect(detectIntent("¡Muchas gracias!")).toBe("thanks");
    expect(detectIntent("До свидания")).toBe("bye");
    expect(detectIntent("我想转人工")).toBe("human");
    expect(detectIntent("배송 조회 부탁해요")).toBe("track");
    expect(detectIntent("こんにちは")).toBe("greeting");
    expect(detectIntent("धन्यवाद")).toBe("thanks");
    expect(detectIntent("مرحبا")).toBe("greeting");
    expect(detectIntent("Porozmawiać z konsultantem")).toBe("human");
    for (const text of [
      "Do you have plus sizes?",
      "Tracksuits for kids",
      "mens jackets",
      "hiking boots",
    ])
      expect(detectIntent(text)).toBeNull();
  });

  it("searches help texts in scripts without spaces or with inflected words", () => {
    const topics = (found: HelpEntry[]) => found.map((entry) => entry.topicId);
    const zh: HelpEntry[] = [
      {
        topicId: "returns",
        questionId: "start",
        question: "如何退货？",
        answer: "在账户的退货页面申请。",
      },
      {
        topicId: "delivery",
        questionId: "times",
        question: "订单什么时候送达？",
        answer: "通常当天发货。",
      },
      {
        topicId: "gift-cards",
        questionId: "redeem",
        question: "如何使用礼品卡？",
        answer: "结账时输入卡号。",
      },
    ];
    expect(topics(findAnswers(zh, "我想退货"))).toEqual(["returns"]);
    expect(topics(findAnswers(zh, "礼品卡怎么用"))).toEqual(["gift-cards"]);
    const ja: HelpEntry[] = [
      {
        topicId: "delivery",
        questionId: "times",
        question: "注文はいつ届きますか？",
        answer: "通常2日以内にお届けします。",
      },
      {
        topicId: "returns",
        questionId: "start",
        question: "返品の方法は？",
        answer: "アカウントから返品できます。",
      },
    ];
    expect(keywords("いつ届きますか")).toEqual(["届き"]);
    expect(topics(findAnswers(ja, "返品したいです"))).toEqual(["returns"]);
    const hi: HelpEntry[] = [
      {
        topicId: "returns",
        questionId: "start",
        question: "मैं रिटर्न कैसे शुरू करूँ?",
        answer: "अपने खाते में जाएँ।",
      },
      {
        topicId: "delivery",
        questionId: "times",
        question: "डिलीवरी कब होगी?",
        answer: "आम तौर पर दो दिन में।",
      },
    ];
    expect(topics(findAnswers(hi, "रिटर्न करना है"))).toEqual(["returns"]);
    const ko: HelpEntry[] = [
      {
        topicId: "returns",
        questionId: "start",
        question: "반품은 어떻게 하나요?",
        answer: "계정에서 반품을 신청하세요.",
      },
      {
        topicId: "delivery",
        questionId: "times",
        question: "언제 도착하나요?",
        answer: "보통 2일 걸립니다.",
      },
    ];
    expect(topics(findAnswers(ko, "반품하고 싶어요"))).toEqual(["returns"]);
  });

  it("ignores words that appear in most answers", () => {
    const fr: HelpEntry[] = [
      {
        topicId: "returns",
        questionId: "start",
        question: "Comment retourner un article ?",
        answer: "Vous pouvez le retourner depuis votre compte.",
      },
      {
        topicId: "delivery",
        questionId: "times",
        question: "Quand arrive ma commande ?",
        answer: "Vous la recevez sous 3 jours.",
      },
      {
        topicId: "orders",
        questionId: "cancel",
        question: "Comment annuler une commande ?",
        answer: "Vous pouvez l'annuler avant l'envoi.",
      },
    ];
    expect(findAnswers(fr, "vous pouvez")).toEqual([]);
    expect(findAnswers(fr, "Je veux annuler ma commande").map((entry) => entry.topicId)).toEqual([
      "orders",
    ]);
    expect(findAnswers(entries, "cancelled").map((entry) => entry.questionId)).toEqual(["cancel"]);
  });

  it("answers questions from the FAQ with a link to the help centre", () => {
    const { replies, state } = say("When will my order arrive?");
    expect(state).toEqual(IDLE);
    expect(replies[0]!.key).toBe("chat.faqIntro");
    expect(replies[1]).toMatchObject({
      kind: "faq",
      key: "help.faq.delivery.times.a",
      title: "help.faq.delivery.times.q",
      links: [{ key: "chat.helpLink", to: "/help?topic=delivery#delivery-times" }],
      quickReplies: true,
    });
  });

  it("falls back with suggestions, greets, thanks and says goodbye", () => {
    expect(say("zebra unicorn").replies[0]).toMatchObject({
      key: "chat.fallback",
      quickReplies: true,
    });
    expect(say("hi").replies[0]!.key).toBe("chat.greeting");
    expect(say("thank you").replies[0]!.key).toBe("chat.thanks");
    expect(say("bye").replies[0]!.key).toBe("chat.goodbye");
    expect(greeting("Emma")).toMatchObject({ key: "chat.greetingNamed", values: { name: "Emma" } });
    expect(greeting(null).key).toBe("chat.greeting");
  });

  it("answers quick replies", () => {
    expect(respond({ kind: "quick", id: "returns" }, IDLE, context()).replies[0]!.key).toBe(
      "help.faq.returns.start.a"
    );
    expect(respond({ kind: "quick", id: "delivery" }, IDLE, context()).replies[0]!.key).toBe(
      "help.faq.delivery.times.a"
    );
    expect(respond({ kind: "quick", id: "giftcards" }, IDLE, context()).replies[0]!.key).toBe(
      "help.faq.gift-cards.redeem.a"
    );
  });
});

describe("order tracking", () => {
  it("asks for the number and the e-mail, then reports the status, tracking and estimate", () => {
    const first = respond({ kind: "quick", id: "track" }, IDLE, context());
    expect(first.state).toEqual({ step: "order_number", attempts: 0 });
    expect(first.replies[0]!.key).toBe("chat.track.askNumber");

    const second = say("It's ord-seed-1003", first.state);
    expect(second.state).toEqual({ step: "order_email", number: "ORD-SEED-1003", attempts: 0 });

    const third = say("emma@example.com", second.state);
    expect(third.state).toEqual(IDLE);
    expect(third.replies.map((reply) => reply.key)).toEqual([
      "chat.track.status.shipped",
      "chat.track.tracking",
      "chat.track.eta",
    ]);
    expect(third.replies[1]!.links?.[0]).toMatchObject({
      to: "https://ups.test/1Z999",
      external: true,
    });
    expect(third.replies[2]).toMatchObject({
      values: { date: "Dec 18, 2026" },
      links: [{ key: "chat.track.viewOrder", to: "/order-status" }],
      quickReplies: true,
    });
  });

  it("starts from a message that already contains the order number", () => {
    expect(say("Where is my order ORD-SEED-1003?").state).toMatchObject({
      step: "order_email",
      number: "ORD-SEED-1003",
    });
    expect(say("ORD-SEED-1003").state).toMatchObject({ step: "order_email" });
  });

  it("skips the e-mail for the signed-in customer's own orders", () => {
    const ctx = context({
      customerId: "cus_emma",
      findOwnOrder: (number) => (number === shipped.number ? shipped : null),
    });
    expect(respond({ kind: "quick", id: "track" }, IDLE, ctx).replies[0]!.key).toBe(
      "chat.track.askNumberSignedIn"
    );
    const { replies, state } = say("ORD-SEED-1003", { step: "order_number", attempts: 0 }, ctx);
    expect(state).toEqual(IDLE);
    expect(replies.at(-1)!.links?.at(-1)).toMatchObject({ to: "/account/orders/ORD-SEED-1003" });
  });

  it("asks again after a wrong number or e-mail and gives up after two tries", () => {
    const wrongNumber = say("my order", { step: "order_number", attempts: 0 });
    expect(wrongNumber.state).toEqual({ step: "order_number", attempts: 1 });
    expect(wrongNumber.replies[0]!.key).toBe("chat.track.badNumber");
    expect(say("still no", wrongNumber.state).replies[0]!.key).toBe("chat.track.giveUp");

    const email = { step: "order_email", number: "ORD-SEED-1003", attempts: 0 } as const;
    expect(say("not an email", email).replies[0]!.key).toBe("chat.track.badEmail");
    expect(say("again", { ...email, attempts: 1 }).replies[0]!.key).toBe("chat.track.giveUp");

    const notFound = say("liam@example.com", email);
    expect(notFound.state).toEqual({ step: "order_number", attempts: 1 });
    expect(notFound.replies.map((reply) => reply.key)).toEqual([
      "chat.track.notFound",
      "chat.track.askNumber",
    ]);
    expect(say("liam@example.com", { ...email, attempts: 1 }).replies[0]!.key).toBe(
      "chat.track.giveUp"
    );
  });

  it("lets the visitor leave the flow", () => {
    expect(say("thanks", { step: "order_number", attempts: 0 }).state).toEqual(IDLE);
    expect(
      say("talk to a person", { step: "order_email", number: "ORD-1", attempts: 0 }).later
    ).toHaveLength(1);
  });

  it("describes collected and delivered orders without tracking", () => {
    const ctx = context({
      findOrder: () => ({
        ...shipped,
        status: "ready_for_pickup",
        tracking: null,
        storeName: "Anchorage",
      }),
    });
    const { replies } = say(
      "emma@example.com",
      { step: "order_email", number: "ORD-1", attempts: 0 },
      ctx
    );
    expect(replies).toHaveLength(1);
    expect(replies[0]).toMatchObject({
      key: "chat.track.status.ready_for_pickup",
      values: { store: "Anchorage" },
    });
  });
});

describe("hand-off", () => {
  it("queues the visitor and explains the demo a little later", () => {
    const { replies, later } = respond({ kind: "quick", id: "human" }, IDLE, context());
    expect(replies[0]).toMatchObject({ key: "chat.handoff.queued", values: { position: 2 } });
    expect(later?.[0]).toMatchObject({
      from: "system",
      key: "chat.handoff.demo",
      links: [{ to: "/contact" }],
    });
  });
});

describe("chat store", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("greets once, types, replies and delivers the hand-off notice later", () => {
    const store = useChatStore.getState();
    store.start("Emma");
    store.start("Emma");
    expect(useChatStore.getState().messages).toHaveLength(1);

    useChatStore.getState().send({ kind: "quick", id: "human" }, "Talk to a person", context());
    expect(useChatStore.getState().typing).toBe(true);
    expect(useChatStore.getState().messages.at(-1)).toMatchObject({
      from: "user",
      text: "Talk to a person",
    });
    vi.advanceTimersByTime(TYPING_MS);
    expect(useChatStore.getState().typing).toBe(false);
    expect(useChatStore.getState().messages.at(-1)).toMatchObject({ key: "chat.handoff.queued" });
    expect(useChatLauncher.getState().unread).toBe(true);
    vi.advanceTimersByTime(LATER_MS);
    expect(useChatStore.getState().messages.at(-1)).toMatchObject({ from: "system" });
  });

  it("clears the conversation and cancels pending replies", () => {
    useChatStore.getState().send({ kind: "text", text: "hi" }, "hi", context());
    useChatStore.getState().clear(null);
    vi.advanceTimersByTime(TYPING_MS * 2);
    expect(useChatStore.getState().messages).toHaveLength(1);
    expect(useChatStore.getState().messages[0]).toMatchObject({ key: "chat.greeting" });
  });

  it("keeps the newest messages", () => {
    for (let index = 0; index < MAX_MESSAGES; index += 1)
      useChatStore.getState().send({ kind: "text", text: "hi" }, `hi ${index}`, context());
    vi.advanceTimersByTime(TYPING_MS);
    expect(useChatStore.getState().messages).toHaveLength(MAX_MESSAGES);
  });
});
