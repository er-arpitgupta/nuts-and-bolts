import type { MessageKey } from "@nb/platform/i18n";
import { createDocumentNumber } from "@nb/platform/lib/id";
import { isValidEmail, validateName } from "../account/validation";

export const MESSAGE_MIN = 20;
export const MESSAGE_MAX = 2000;
export const COMPANY_MAX = 120;

export interface ContactFormValues {
  name: string;
  email: string;
  company: string;
  /** One of the storefront's contact topics (labels: `contact.topic.<topic>`). */
  topic: string;
  orderNumber: string;
  message: string;
}

export type ContactErrors = Partial<Record<keyof ContactFormValues, MessageKey>>;

/** Field order, used to focus the first invalid field. */
export const CONTACT_FIELDS: Array<keyof ContactFormValues> = [
  "name",
  "email",
  "company",
  "topic",
  "orderNumber",
  "message",
];

export const EMPTY_CONTACT: ContactFormValues = {
  name: "",
  email: "",
  company: "",
  topic: "",
  orderNumber: "",
  message: "",
};

const ORDER_NUMBER = /^[A-Za-z0-9][A-Za-z0-9-]{3,29}$/;

/** Client-side validation; returns i18n error keys per field (empty when valid). */
export function validateContactForm(
  values: ContactFormValues,
  topics: readonly string[]
): ContactErrors {
  const errors: ContactErrors = {};
  const nameError = validateName(values.name);
  if (nameError) errors.name = nameError;
  if (!values.email.trim()) errors.email = "validation.required";
  else if (!isValidEmail(values.email)) errors.email = "validation.email";
  if (values.company.trim().length > COMPANY_MAX) errors.company = "validation.tooLong";
  if (!topics.includes(values.topic)) errors.topic = "contact.validation.topic";
  const orderNumber = values.orderNumber.trim();
  if (orderNumber && !ORDER_NUMBER.test(orderNumber))
    errors.orderNumber = "contact.validation.orderNumber";
  const message = values.message.trim();
  if (!message) errors.message = "validation.required";
  else if (message.length < MESSAGE_MIN) errors.message = "contact.validation.messageShort";
  else if (message.length > MESSAGE_MAX) errors.message = "validation.tooLong";
  return errors;
}

/** Support ticket reference, e.g. "SR-261216-0427". */
export const createReference = (now: Date = new Date(), random: () => number = Math.random) =>
  createDocumentNumber("SR", [], now, random);
