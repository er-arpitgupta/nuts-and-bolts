import type { Message } from "@nb/platform/i18n";

export default {
  "auth.invalidCredentials": "The email or password is incorrect.",
  "auth.deactivated": "This account has been deactivated. Contact your company administrator.",
  "auth.passwordNotSet":
    "This account doesn't have a password yet. Use “Forgot password?” to set one, or ask your company administrator for a temporary password.",
  "auth.applicationPending":
    "Your trade account application for this email is still being reviewed. You can sign in once it's approved.",
  "auth.applicationRejected":
    "The trade account application for this email wasn't approved. Check its status to see why, or talk to our sales team.",
  "auth.sessionExpired": "Your session has expired. Please sign in again.",
  "auth.wrongPassword": "The current password is incorrect.",
  "auth.signedOut": "You've been signed out.",
  "auth.panel.title": "One trade account for your whole team",
  "auth.panel.pricing": "Volume pricing and quotes on every product",
  "auth.panel.terms": "Net 30 and Net 60 payment terms with a credit line",
  "auth.panel.approvals": "Spending limits and approval workflows for your team",
  "auth.panel.delivery": "Fast delivery or pick-up from eight branches",
  "auth.panel.review": "Applications reviewed within one business day",

  "auth.fields.email": "Work email",
  "auth.fields.emailPlaceholder": "name@company.com",
  "auth.fields.password": "Password",
  "auth.fields.name": "Full name",

  "auth.login.title": "Sign in to your account",
  "auth.login.subtitle": "Welcome back. Sign in to see your prices, orders and approvals.",
  "auth.login.submit": "Sign in",
  "auth.login.submitting": "Signing in…",
  "auth.login.welcome": "Welcome back, {name}!",
  "auth.login.remember": "Keep me signed in",
  "auth.login.rememberHint": "For 7 days on this device. Don't use on shared computers.",
  "auth.login.forgot": "Forgot password?",
  "auth.login.failedTitle": "We couldn't sign you in",
  "auth.login.noAccount": "New to {app}? <register>Apply for a trade account</register>",

  "auth.demo.title": "Try a demo account",
  "auth.demo.description": "Sign in instantly as one of the demo users to explore each role.",
  "auth.demo.buyer": "Places orders; large orders need approval",
  "auth.demo.approver": "Approves the team's orders above their limit",
  "auth.demo.operator": "Runs the store: applications, users, quotes and all orders",
  "auth.demo.signInAs": "Sign in as {role} ({email})",

  "auth.register.terms": "I agree to the terms of trade and the privacy notice.",
  "auth.register.termsRequired": "Please accept the terms to continue.",
  "auth.register.haveAccount": "Already have an account? <login>Sign in</login>",

  "auth.forgot.title": "Reset your password",
  "auth.forgot.subtitle":
    "Enter the email you sign in with and we'll send you a link to choose a new password.",
  "auth.forgot.submit": "Send reset link",
  "auth.forgot.sentTitle": "Check your inbox",
  "auth.forgot.sentBody":
    "If an account exists for {email}, you'll receive an email with a reset link shortly. The link expires in 30 minutes.",
  "auth.forgot.sentHint":
    "Didn't get it? Check your spam folder, or ask your company administrator to set a temporary password for you.",
  "auth.forgot.demoNote": "This is a demo store, so no email is actually sent.",
  "auth.forgot.tryAnother": "Use a different email",
  "auth.forgot.backToSignIn": "Back to sign in",
} satisfies Record<`auth.${string}`, Message>;
