import type { Message } from "@nb/platform/i18n";

/** Contact page: topics (`contact.topic.*`) and copy (owner: content). */
export default {
  "contact.description":
    "Questions about an order, a return or a product? Send us a message and we'll get back to you within one business day.",
  "contact.form.orderNumberHint": "For example ORD-261201-0042.",
  "contact.support.helpBody":
    "Most questions about delivery, returns, payments and rewards are answered in the help centre.",
  "contact.topic.order": "An order I placed",
  "contact.topic.delivery": "Delivery or click & collect",
  "contact.topic.returns": "Returns, exchanges and refunds",
  "contact.topic.product": "A product or its availability",
  "contact.topic.payment": "Payments, pay later or gift cards",
  "contact.topic.account": "My account, Rewards or privacy",
  "contact.topic.other": "Something else",
  "contact.chat.title": "Chat with Bolt",
  "contact.chat.body":
    "Get instant answers about orders, delivery and returns, or ask to talk to a person.",
  "contact.chat.open": "Start a chat",
} satisfies Record<`contact.${string}`, Message>;
