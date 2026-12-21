import type { Message } from "@nb/platform/i18n";

/** "Apply for a trade account": the application form, its status page and the operator's review. */
export default {
  "apply.title": "Apply for a trade account",
  "apply.subtitle":
    "Tell us about your business. We review every application within one business day and set up your prices, payment terms and account manager.",
  "apply.steps.label": "How it works",
  "apply.steps.apply": "Tell us about your business",
  "apply.steps.review": "We review it within one business day",
  "apply.steps.open": "Your account opens with your prices and terms",
  "apply.choose": "Choose an option",
  "apply.errorItem": "{field}: {error}",

  "apply.section.company": "Your company",
  "apply.section.companyHint": "The business that will buy from us and pay our invoices.",
  "apply.section.contact": "Main contact",
  "apply.section.contactHint":
    "You become the administrator of the account and can invite colleagues once it's open.",
  "apply.section.billing": "Billing address",
  "apply.section.billingHint": "Invoices are addressed to your company at this address.",
  "apply.section.terms": "Payment terms",
  "apply.section.termsHint":
    "Net terms are subject to a credit check. Your account manager can change them later.",
  "apply.section.more": "Anything else?",
  "apply.section.moreHint": "Optional, but it helps us set up your account.",

  "apply.fields.legalName": "Legal company name",
  "apply.fields.tradingName": "Trading name",
  "apply.fields.tradingNameHint": "Only if it differs from the legal name.",
  "apply.fields.taxId": "Tax / VAT ID",
  "apply.fields.taxIdHint": "Your EIN, VAT or GST number as it appears on your registration.",
  "apply.fields.industry": "Industry",
  "apply.fields.website": "Website",
  "apply.fields.employees": "Number of employees",
  "apply.fields.monthlySpend": "Expected monthly spend",
  "apply.fields.monthlySpendHint": "In US dollars. It helps us suggest the right credit line.",
  "apply.fields.emailHint": "We send the decision and your sign-in details to this address.",
  "apply.fields.phoneHint": "We may call to confirm a few details.",
  "apply.fields.terms": "Requested payment terms",
  "apply.fields.referral": "How did you hear about us?",
  "apply.fields.message": "Message",
  "apply.fields.messagePlaceholder":
    "Products you need, delivery locations, questions for our team…",
  "apply.fields.consent": "Terms of trade",

  "apply.terms.PREPAID": "Pay by card with every order. No credit check.",
  "apply.terms.NET30": "Pay by invoice within 30 days, after a credit check.",
  "apply.terms.NET60": "Pay by invoice within 60 days, for established businesses.",

  "apply.industry.food-service": "Restaurants & food service",
  "apply.industry.hospitality": "Hotels & hospitality",
  "apply.industry.retail": "Retail",
  "apply.industry.office": "Offices & professional services",
  "apply.industry.education": "Education",
  "apply.industry.healthcare": "Healthcare",
  "apply.industry.construction": "Construction & facilities",
  "apply.industry.manufacturing": "Manufacturing",
  "apply.industry.sports": "Sports & leisure",
  "apply.industry.other": "Other",

  "apply.range.between": "{min}–{max}",
  "apply.range.atLeast": "{min} or more",
  "apply.range.under": "Under {max}",

  "apply.referral.search": "Search engine",
  "apply.referral.recommendation": "Recommendation",
  "apply.referral.trade-show": "Trade show or event",
  "apply.referral.sales-rep": "One of our sales reps",
  "apply.referral.social": "Social media",
  "apply.referral.other": "Other",

  "apply.errors.taxId": "Enter the tax or VAT ID as it appears on your registration documents.",
  "apply.errors.website": "Enter a web address like www.example.com.",
  "apply.errors.pending": "An application with this email is already being reviewed.",

  "apply.submit": "Submit application",
  "apply.submitting": "Submitting your application…",

  "apply.submitted.title": "Application received",
  "apply.submitted.body":
    "Thank you, {name}. We've received the application for {company} and will review it within one business day.",
  "apply.submitted.reference": "Your reference",
  "apply.submitted.copy": "Copy reference",
  "apply.submitted.next": "What happens next",
  "apply.submitted.step1": "Our team checks your company details and, for net terms, your credit.",
  "apply.submitted.step2": "We may call you on {phone} if we have questions.",
  "apply.submitted.step3":
    "Once approved, your account manager sends your sign-in details to {email}.",
  "apply.submitted.keep":
    "Keep your reference: with your email address, it lets you check the status of your application at any time.",
  "apply.submitted.demoNote":
    "This is a demo store: sign in as the store operator to review the application.",

  "apply.status.pending": "Under review",
  "apply.status.approved": "Approved",
  "apply.status.rejected": "Not approved",
  "apply.status.check": "Check application status",
  "apply.status.title": "Check your application",
  "apply.status.subtitle":
    "Enter the email address you applied with and the reference from your confirmation.",
  "apply.status.reference": "Application reference",
  "apply.status.referenceHint": "For example APP-261217-0042.",
  "apply.status.referenceInvalid":
    "Enter the reference as shown in your confirmation, for example APP-261217-0042.",
  "apply.status.submit": "Check status",
  "apply.status.notFoundTitle": "No matching application",
  "apply.status.notFound":
    "We couldn't find an application with this email and reference. Check both and try again.",
  "apply.status.resultTitle": "Application {reference}",
  "apply.status.submittedOn": "Submitted on {date}",
  "apply.status.pendingBody":
    "Our team is reviewing the application for {company}. We usually reply within one business day.",
  "apply.status.approvedBody":
    "Good news: the trade account for {company} is open. Your account manager {manager} sends your sign-in details by email.",
  "apply.status.decidedOn": "Decided on",
  "apply.status.rejectedBody": "We couldn't open a trade account for {company} this time.",
  "apply.status.rejectedHelp":
    "If something has changed, talk to our sales team or send us a new application.",
  "apply.status.reapply": "Apply again",
  "apply.status.another": "Check another application",

  "apply.admin.title": "Trade account applications",
  "apply.admin.description":
    "Review businesses that applied, set their payment terms and open their accounts.",
  "apply.admin.pending": {
    zero: "Nothing to review",
    one: "{count} to review",
    other: "{count} to review",
  },
  "apply.admin.searchLabel": "Search applications",
  "apply.admin.searchPlaceholder": "Company, contact, email or reference",
  "apply.admin.results": {
    zero: "No applications",
    one: "{count} application",
    other: "{count} applications",
  },
  "apply.admin.caption": "Trade account applications",
  "apply.admin.col.company": "Company",
  "apply.admin.col.reference": "Reference",
  "apply.admin.col.contact": "Contact",
  "apply.admin.col.terms": "Requested terms",
  "apply.admin.col.submitted": "Submitted",
  "apply.admin.col.status": "Status",
  "apply.admin.review": "Review",
  "apply.admin.reviewNamed": "Review the application from {company}",
  "apply.admin.emptyTitle": "No applications yet",
  "apply.admin.emptyBody": "Businesses that apply for a trade account appear here.",
  "apply.admin.back": "All applications",
  "apply.admin.submittedOn": "Reference {reference} · submitted {date}",
  "apply.admin.newTab": "(opens in a new tab)",
  "apply.admin.noMessage": "No message.",
  "apply.admin.notFoundTitle": "Application not found",
  "apply.admin.notFoundBody": "It may have been removed, or the link is wrong.",
  "apply.admin.decidedBy": "{name} · {date}",
  "apply.admin.accountOpened": "Account opened",
  "apply.admin.approvedTerms": "{terms} · credit limit {limit} · account manager {manager}",
  "apply.admin.approveTitle": "Open a trade account for {company}",
  "apply.admin.approveBody":
    "Creates the company account and its first administrator, {name}, with a temporary password.",
  "apply.admin.requested": "Requested: {terms}",
  "apply.admin.creditHint": "Suggested from the expected monthly spend.",
  "apply.admin.manager": "Account manager",
  "apply.admin.approveSubmit": "Approve and open account",
  "apply.admin.approved": "Trade account opened for {company}",
  "apply.admin.rejectTitle": "Reject the application from {company}",
  "apply.admin.rejectBody":
    "The applicant sees your reason when they check the status of their application.",
  "apply.admin.reasonHint": "Required. Explain what's missing or why we can't open an account.",
  "apply.admin.rejected": "Application from {company} rejected",
  "apply.admin.errors.notAllowed":
    "This application has already been decided, or you can't review it.",
  "apply.admin.errors.reasonRequired": "Add a reason so the applicant knows why.",
  "apply.admin.errors.creditRequired": "Net terms need a credit limit above zero.",
} satisfies Record<`apply.${string}`, Message>;
