import type { Message } from "@nb/platform/i18n";

/** Theme, language and currency preferences; form validation messages; error pages. */
export default {
  "prefs.title": "Preferences",
  "prefs.theme": "Theme",
  "prefs.themeLight": "Light",
  "prefs.themeDark": "Dark",
  "prefs.themeSystem": "System",
  "prefs.themeHint": "System follows your device's light or dark setting.",
  "prefs.toggleTheme": "Change theme (current: {theme})",
  "prefs.language": "Language",
  "prefs.languageHint":
    "Product names and descriptions come from the supplier and stay in English.",
  "prefs.chooseLanguage": "Choose language",
  "prefs.currency": "Currency",
  "prefs.chooseCurrency": "Choose display currency",
  "prefs.currencyHint":
    "Prices are converted from USD at reference rates for display. Orders and invoices are billed in USD.",
  "prefs.catalogView": "Product list layout",
  "prefs.gridView": "Grid",
  "prefs.listView": "List",
  "prefs.pageSize": "Products per page",
  "prefs.region": "Language & currency",

  "validation.required": "This field is required.",
  "validation.tooLong": "This is too long.",
  "validation.email": "Enter a valid email address, like name@company.com.",
  "validation.emailTaken": "An account with this email already exists.",
  "validation.phone": "Enter a valid phone number (7 to 15 digits).",
  "validation.passwordLength": "Use at least 8 characters.",
  "validation.passwordMix": "Use letters and numbers.",
  "validation.passwordSame": "The new password must be different from the current one.",
  "validation.passwordMatch": "The passwords do not match.",
  "validation.number": "Enter a valid number.",
  "validation.positive": "Enter an amount greater than zero.",
  "validation.date": "Enter a valid date.",
  "validation.futureDate": "Choose a date in the future.",
  "validation.fixErrors": {
    one: "Please fix {count} error below.",
    other: "Please fix {count} errors below.",
  },

  "errors.notFoundTitle": "Page not found",
  "errors.notFoundBody": "The page you're looking for doesn't exist or has moved.",
  "errors.forbiddenTitle": "You don't have access",
  "errors.forbiddenBody":
    "This page is only available to users with the right role. Ask your company administrator if you need access.",
  "errors.crashTitle": "Something went wrong",
  "errors.crashBody": "An unexpected error occurred. Reload the page or go back to the home page.",
  "errors.reload": "Reload page",
  "errors.goHome": "Go to home page",
  "errors.details": "Technical details",
  "errors.signInRequired": "Please sign in to continue.",
} satisfies Record<`${"prefs" | "validation" | "errors"}.${string}`, Message>;
