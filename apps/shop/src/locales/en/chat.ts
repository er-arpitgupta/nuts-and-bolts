import type { Message } from "@nb/platform/i18n";

/** Chat assistant (owner: content). */
export default {
  "chat.open": "Chat with us",
  "chat.openUnread": "Chat with us (new message)",
  "chat.title": "Bolt, the shop assistant",
  "chat.status": "Replies instantly · Team on weekdays 7 am–7 pm ET",
  "chat.close": "Close chat",
  "chat.clear": "Clear conversation",
  "chat.cleared": "Conversation cleared",
  "chat.log": "Conversation with Bolt",
  "chat.inputLabel": "Your message",
  "chat.placeholder": "Ask about orders, delivery, returns…",
  "chat.send": "Send",
  "chat.typing": "Bolt is typing…",
  "chat.you": "You",
  "chat.bot": "Bolt",
  "chat.notice": "Notice",
  "chat.quick.label": "Suggested questions",
  "chat.quick.track": "Track my order",
  "chat.quick.returns": "Returns",
  "chat.quick.delivery": "Delivery times",
  "chat.quick.giftcards": "Gift cards",
  "chat.quick.human": "Talk to a person",
  "chat.greeting":
    "Hi! I'm Bolt, the Nuts & Bolts Shop assistant. I can track an order, answer questions about delivery, returns and gift cards, or put you in touch with our team. How can I help?",
  "chat.greetingNamed":
    "Hi {name}! I'm Bolt, the Nuts & Bolts Shop assistant. I can track an order, answer questions about delivery, returns and gift cards, or put you in touch with our team. How can I help?",
  "chat.faqIntro": "Here's what I found in our help centre:",
  "chat.helpLink": "More answers in the help centre",
  "chat.fallback":
    "Sorry, I didn't quite get that. Try one of the suggestions below, or ask in a few words, like “return an item”.",
  "chat.thanks": "You're welcome! Is there anything else I can help with?",
  "chat.goodbye": "Thanks for chatting. Have a great day!",
  "chat.track.askNumber":
    "Sure! What's your order number? You'll find it in your confirmation e-mail, for example ORD-261201-0042.",
  "chat.track.askNumberSignedIn":
    "Sure! What's the order number? You can also see all your orders in My orders.",
  "chat.track.badNumber":
    "That doesn't look like an order number. It starts with ORD-, for example ORD-261201-0042.",
  "chat.track.askEmail": "Thanks! Which e-mail address did you use for order {number}?",
  "chat.track.badEmail":
    "Please enter the e-mail address you used at checkout, like name@example.com.",
  "chat.track.notFound":
    "I couldn't find order {number} with that e-mail address. Please check both and try again.",
  "chat.track.giveUp":
    "I still can't find it, sorry. Our team can look it up for you: use the contact form or call {phone}.",
  "chat.track.status.pending_payment": "Order {number} is waiting for payment.",
  "chat.track.status.confirmed": "Order {number} is confirmed and will be packed soon.",
  "chat.track.status.processing":
    "Order {number} is being packed. We'll let you know as soon as it ships.",
  "chat.track.status.shipped": "Good news: order {number} has shipped!",
  "chat.track.status.out_for_delivery": "Order {number} is out for delivery and arrives today.",
  "chat.track.status.delivered":
    "Order {number} was delivered. If something isn't right, you can return it within {days} days.",
  "chat.track.status.ready_for_pickup":
    "Order {number} is ready to collect at our {store} store. Bring your order number to the counter.",
  "chat.track.status.collected": "Order {number} was collected from our {store} store.",
  "chat.track.status.cancelled": "Order {number} was cancelled, and any payment has been refunded.",
  "chat.track.status.returned": "Order {number} was returned and refunded.",
  "chat.track.status.partially_returned":
    "Some items of order {number} were returned and refunded.",
  "chat.track.tracking": "It's travelling with {carrier}, tracking number {tracking}.",
  "chat.track.eta": "Estimated delivery: {date}.",
  "chat.track.viewOrder": "View order details",
  "chat.track.trackParcel": "Track the parcel on the {carrier} website",
  "chat.handoff.queued":
    "I'm connecting you with our customer care team. You're number {position} in the queue (about {minutes} min).",
  "chat.handoff.demo":
    "This is a demo store, so no one will join the chat. For a real reply within one business day, use the contact form or call {phone}.",
  "chat.handoff.contact": "Open the contact form",
  "chat.newTab": "(opens in a new tab)",
} satisfies Record<`chat.${string}`, Message>;
