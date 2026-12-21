import type { Message } from "@nb/platform/i18n";

export default {
  "contact.description":
    "Questions about an order, a quote or your account? Send us a message and our team will get back to you within one business day.",

  "contact.form.orderNumberHint": "For example ORD-SEED-1009 or RFQ-SEED-3001.",

  "contact.topic.order": "An existing order",
  "contact.topic.quote": "A quote or bulk pricing",
  "contact.topic.account": "My account or sign-in",
  "contact.topic.billing": "Invoices, credit or payment",
  "contact.topic.product": "Product information",
  "contact.topic.other": "Something else",

  "contact.support.managerTitle": "Your account manager",
  "contact.support.helpBody":
    "Most questions about pricing, quotes, approvals and payments are answered in the help center.",
} satisfies Record<`contact.${string}`, Message>;
