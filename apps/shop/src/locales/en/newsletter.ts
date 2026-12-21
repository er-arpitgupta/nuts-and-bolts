import type { Message } from "@nb/platform/i18n";

/** Newsletter sign-up (owner: content). */
export default {
  "newsletter.title": "Get 10% off your first order",
  "newsletter.email": "Email address",
  "newsletter.subscribe": "Subscribe",
  "newsletter.success": "You're on the list!",
  "newsletter.description":
    "New arrivals, flash sales and members-only offers, about once a week. No spam, ever.",
  "newsletter.consent":
    "Yes, send me news and offers by e-mail. I can unsubscribe at any time. See our <privacy>privacy policy</privacy>.",
  "newsletter.consentRequired": "Please tick the box to agree to receive our e-mails.",
  "newsletter.pending.title": "Check your inbox",
  "newsletter.pending.body":
    "We've sent a confirmation link to {email}. Open it to confirm your subscription and get your code.",
  "newsletter.pending.demo": "Open the confirmation e-mail (demo)",
  "newsletter.pending.resend": "Resend e-mail",
  "newsletter.pending.resent": "We've sent the confirmation e-mail again",
  "newsletter.pending.change": "Use a different address",
  "newsletter.confirmed.title": "You're subscribed!",
  "newsletter.confirmed.body": "Welcome aboard. Here's 10% off your first order:",
  "newsletter.already": "{email} is already subscribed. Here's your welcome code again:",
  "newsletter.code": "Your welcome code",
  "newsletter.copyCode": "Copy code",
  "newsletter.codeCopied": "Code copied",
  "newsletter.applyCode": "Add to my cart",
  "newsletter.codeApplied": "{code} will be applied to your cart",
  "newsletter.subscribedAs": "Subscribed as {email}",
  "newsletter.unsubscribe": "Unsubscribe",
  "newsletter.unsubscribed": "You've been unsubscribed. Sorry to see you go!",
} satisfies Record<`newsletter.${string}`, Message>;
