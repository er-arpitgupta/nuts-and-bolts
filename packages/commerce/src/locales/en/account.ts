import type { Message } from "@nb/platform/i18n";

/** Address book, password field and other customer-account building blocks. */
export default {
  "account.addresses.addTitle": "Add an address",
  "account.addresses.editTitle": "Edit address",
  "account.addresses.save": "Save address",
  "account.addresses.untitled": "Address",
  "account.addresses.defaultShipping": "Default shipping",
  "account.addresses.defaultBilling": "Default billing",
  "account.addresses.makeDefault": "Make default",
  "account.addresses.setDefaultShipping": "Use as default shipping address",
  "account.addresses.setDefaultBilling": "Use as default billing address",
  "account.addresses.useForShipping": "Make this my default shipping address",
  "account.addresses.useForBilling": "Make this my default billing address",
  "account.addresses.actionsFor": "More actions for {label}",
  "account.addresses.editNamed": "Edit {label}",
  "account.addresses.deleteNamed": "Delete {label}",
  "account.addresses.label": "Label",
  "account.addresses.contactName": "Contact name",
  "account.addresses.company": "Company",
  "account.addresses.line1": "Street address",
  "account.addresses.line2": "Apartment, suite, unit, building (optional)",
  "account.addresses.city": "City",
  "account.addresses.region": "State / province / region",
  "account.addresses.postalCode": "Postal code",
  "account.addresses.country": "Country",
  "account.addresses.phone": "Phone",
} satisfies Record<`account.${string}`, Message>;
