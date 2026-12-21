import type { Message } from "@nb/platform/i18n";

/** Checkout and order confirmation (owner: checkout). */
export default {
  "checkout.title": "Checkout",
  "checkout.backToCart": "Back to cart",
  "checkout.progress": "Checkout progress",
  "checkout.stepOf": "Step {step} of {total}: {name}",
  "checkout.step.contact": "Contact",
  "checkout.step.age": "Age check",
  "checkout.step.delivery": "Delivery",
  "checkout.step.payment": "Payment",
  "checkout.step.review": "Review",
  "checkout.continueTo": "Continue to {step}",
  "checkout.back": "Back",
  "checkout.edit": "Edit",
  "checkout.editSection": "Edit {section}",
  "checkout.loading": "Loading checkout…",
  "checkout.errorItem": "{field}: {error}",

  "checkout.contact.title": "Contact details",
  "checkout.contact.description": "We'll send your confirmation and delivery updates here.",
  "checkout.contact.phone": "Mobile number",
  "checkout.contact.phoneHint": "Optional. The courier may text you about the delivery.",
  "checkout.contact.marketing": "Email me offers and new arrivals",
  "checkout.contact.signIn":
    "Have an account? <login>Sign in</login> for faster checkout and Rewards points.",
  "checkout.contact.signedInAs": "Signed in as {name}",

  "checkout.age.title": "Confirm your age",
  "checkout.age.description": "{items} can only be sold to customers aged {age} or over.",
  "checkout.age.birthDate": "Date of birth",
  "checkout.age.hint": "We'll check ID on delivery or collection.",
  "checkout.age.under": "You must be {age} or older to buy these items.",
  "checkout.age.verified": "Age confirmed ({age}+)",
  "checkout.age.blocked":
    "The date of birth in your account shows you're under {age}, so these items can't be ordered. Remove them from your cart to continue.",

  "checkout.delivery.title": "Delivery method",
  "checkout.delivery.methodLabel": "How do you want to get your order?",
  "checkout.delivery.arrives": "Arrives {from} – {to}",
  "checkout.delivery.nextDay": "Choose a day and a time window",
  "checkout.delivery.readyBy": "Ready to collect from {date}",
  "checkout.delivery.pickupHint": "Ready in 2 hours at the branch you choose",
  "checkout.delivery.freeOver": "Free on orders over {amount}",
  "checkout.delivery.preorder": "Includes pre-order items: dates count from {date}.",

  "checkout.address.title": "Delivery address",
  "checkout.address.billingTitle": "Billing address",
  "checkout.address.billingHint": "We need a billing address for click & collect orders.",
  "checkout.address.savedLabel": "Your saved addresses",
  "checkout.address.new": "Use a new address",
  "checkout.address.save": "Save this address to my account",
  "checkout.address.default": "Default",
  "checkout.address.suggestions": "Address suggestions",
  "checkout.address.suggestionCount": {
    zero: "No suggestions",
    one: "{count} suggestion available. Use the arrow keys to choose.",
    other: "{count} suggestions available. Use the arrow keys to choose.",
  },
  "checkout.address.autocompleteHint": "Start typing your street or city for suggestions.",

  "checkout.slot.date": "Delivery day",
  "checkout.slot.window": "Time window",
  "checkout.slot.chooseDate": "Choose a delivery day.",
  "checkout.slot.chooseWindow": "Choose a time window.",

  "checkout.store.title": "Collection branch",
  "checkout.store.choose": "Choose a branch to collect from.",
  "checkout.store.inStock": "All items in stock: ready {date}",
  "checkout.store.transfer": {
    one: "{count} item comes from our warehouse: ready {date}",
    other: "{count} items come from our warehouse: ready {date}",
  },

  "checkout.validation.chooseAddress": "Choose an address or enter a new one.",
  "checkout.validation.paymentUnavailable":
    "This payment method isn't available for your order. Choose another one.",
  "checkout.validation.chooseBank": "Choose your bank.",
  "checkout.validation.chooseCard": "Choose one of your saved cards.",
  "checkout.validation.acceptTerms": "Please accept the terms of sale to place your order.",

  "checkout.payment.title": "Payment",
  "checkout.payment.description": "All payments are secure and encrypted.",
  "checkout.payment.covered":
    "Your gift cards and points pay for the whole order: nothing left to pay.",
  "checkout.payment.express": "Paying with {method}",
  "checkout.payment.expressChange": "Pay another way",

  "checkout.review.title": "Review your order",
  "checkout.review.description": "Check the details, then place your order.",
  "checkout.review.contact": "Contact",
  "checkout.review.delivery": "Delivery",
  "checkout.review.payment": "Payment",
  "checkout.review.items": "Items",
  "checkout.review.account":
    "Create an account to track this order and earn {points} Rewards points",
  "checkout.review.accountHint": "Uses the email above. You'll be signed in after you order.",
  "checkout.review.accountRequired":
    "Subscriptions need an account so you can manage deliveries, so we'll create one for you.",
  "checkout.review.password": "Choose a password",
  "checkout.review.accountExists":
    "You already have an account with this email. <login>Sign in</login> to use it.",
  "checkout.review.terms":
    "I agree to the <terms>terms of sale</terms> and have read the <privacy>privacy policy</privacy>.",
  "checkout.review.place": "Place order · {total}",
  "checkout.review.placing": "Placing your order…",
  "checkout.review.earn": "You'll earn {points} Rewards points with this order.",

  "checkout.error.title": "We couldn't place your order",
  "checkout.error.empty": "Your cart has no items that can be ordered.",
  "checkout.error.giftCardChanged":
    "A gift card balance changed. Check your gift cards and try again.",
  "checkout.error.pointsChanged":
    "Your points balance changed. Check the points you're using and try again.",
  "checkout.error.account": "We couldn't create your account. Check the details below.",
  "checkout.error.generic": "Something went wrong and you haven't been charged. Please try again.",

  "checkout.summary.title": "Order summary",
  "checkout.summary.show": "Show order summary",
  "checkout.summary.items": "Items in your order",
  "checkout.summary.quantity": "Quantity {count}",

  "checkout.receipt.title": "Receipt",
  "checkout.receipt.date": "Order date: {date}",
  "checkout.receipt.item": "Item",
  "checkout.receipt.thanks": "Thank you for shopping with Nuts & Bolts Shop!",
  "checkout.receipt.questions": "Questions? Email us at {email}.",
  "checkout.receipt.demo": "Demo store: no real payment was taken and nothing will be delivered.",

  "checkout.confirmation.metaTitle": "Order confirmed",
  "checkout.confirmation.title": "Thank you, {name}!",
  "checkout.confirmation.titleGuest": "Thank you for your order!",
  "checkout.confirmation.body":
    "We've sent a confirmation to {email} and will let you know when it ships.",
  "checkout.confirmation.bodyPickup":
    "We've sent a confirmation to {email} and will email you when it's ready to collect.",
  "checkout.confirmation.orderNumber": "Order number",
  "checkout.confirmation.copyNumber": "Copy order number",
  "checkout.confirmation.estimatedDelivery": "Estimated delivery",
  "checkout.confirmation.pickupFrom": "Collect from",
  "checkout.confirmation.total": "Total",
  "checkout.confirmation.points": "+{points} Rewards points added to your balance",
  "checkout.confirmation.tierUp": "You're now a {tier} member!",
  "checkout.confirmation.viewOrder": "View order",
  "checkout.confirmation.emailPreview": "View confirmation email",
  "checkout.confirmation.notFoundTitle": "We can't show this order",
  "checkout.confirmation.notFoundBody":
    "Look it up with the order number and the email you used at checkout.",
  "checkout.confirmation.lookup": "Find my order",
  "checkout.confirmation.nextSteps": "What happens next",
  "checkout.confirmation.step.email": "A confirmation email is on its way to you.",
  "checkout.confirmation.step.prepare": "We're getting your order ready.",
  "checkout.confirmation.step.ship": "You'll get a tracking link as soon as it ships.",
  "checkout.confirmation.step.pickup": "We'll email you when it's ready to collect at {store}.",
  "checkout.confirmation.step.subscription":
    "Your subscribe & save deliveries have started. Manage them in your account.",
  "checkout.confirmation.account.title": "Save your details for next time",
  "checkout.confirmation.account.body":
    "Create an account to track this order, check out faster and get {points} welcome points.",
  "checkout.confirmation.account.password": "Password",
  "checkout.confirmation.account.submit": "Create account",
  "checkout.confirmation.account.done": "Your account is ready and this order is saved in it.",
  "checkout.confirmation.account.exists":
    "You already have an account with {email}. <login>Sign in</login> to see your orders.",

  "checkout.email.title": "Confirmation email",
  "checkout.email.subject": "Your Nuts & Bolts Shop order {number}",
  "checkout.email.from": "From: Nuts & Bolts Shop <{email}>",
  "checkout.email.to": "To: {email}",
  "checkout.email.greeting": "Hi {name},",
  "checkout.email.intro": "Thanks for your order! Here's what you bought.",
  "checkout.email.outro": "We'll email you again when your order is on its way.",
  "checkout.email.demo": "Preview only: the demo store doesn't send emails.",
} satisfies Record<`checkout.${string}`, Message>;
