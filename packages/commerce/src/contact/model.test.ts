import { describe, expect, it } from "vitest";
import {
  createReference,
  EMPTY_CONTACT,
  MESSAGE_MAX,
  MESSAGE_MIN,
  validateContactForm as validate,
  type ContactFormValues,
} from "./model";

const TOPICS = ["order", "account", "product", "other"];
const validateContactForm = (values: ContactFormValues) => validate(values, TOPICS);

const valid: ContactFormValues = {
  name: "Neha Sharma",
  email: "neha.sharma@gmail.com",
  company: "Acme Industrial Supply Co.",
  topic: "order",
  orderNumber: "ORD-SEED-1009",
  message: "One carton of the delivery arrived damaged. Can you send a replacement?",
};

describe("validateContactForm", () => {
  it("accepts a complete form, and company and order number are optional", () => {
    expect(validateContactForm(valid)).toEqual({});
    expect(validateContactForm({ ...valid, company: "", orderNumber: "  " })).toEqual({});
  });

  it("requires name, email, topic and message", () => {
    expect(validateContactForm(EMPTY_CONTACT)).toEqual({
      name: "validation.required",
      email: "validation.required",
      topic: "contact.validation.topic",
      message: "validation.required",
    });
  });

  it("checks the email format and the order number pattern", () => {
    expect(validateContactForm({ ...valid, email: "neha@" }).email).toBe("validation.email");
    expect(validateContactForm({ ...valid, orderNumber: "#12" }).orderNumber).toBe(
      "contact.validation.orderNumber"
    );
    expect(
      validateContactForm({ ...valid, orderNumber: "ord-261216-0042" }).orderNumber
    ).toBeUndefined();
  });

  it("enforces the message length after trimming", () => {
    expect(
      validateContactForm({ ...valid, message: `   ${"a".repeat(MESSAGE_MIN - 1)}   ` }).message
    ).toBe("contact.validation.messageShort");
    expect(
      validateContactForm({ ...valid, message: "a".repeat(MESSAGE_MIN) }).message
    ).toBeUndefined();
    expect(validateContactForm({ ...valid, message: "a".repeat(MESSAGE_MAX + 1) }).message).toBe(
      "validation.tooLong"
    );
  });

  it("rejects unknown topics and overly long names or companies", () => {
    expect(
      validateContactForm({ ...valid, topic: "sales" as ContactFormValues["topic"] }).topic
    ).toBe("contact.validation.topic");
    expect(validateContactForm({ ...valid, name: "x".repeat(81) }).name).toBe("validation.tooLong");
    expect(validateContactForm({ ...valid, company: "x".repeat(121) }).company).toBe(
      "validation.tooLong"
    );
  });
});

describe("createReference", () => {
  it("builds a dated support reference", () => {
    expect(createReference(new Date(2026, 11, 16), () => 0.0427)).toBe("SR-261216-0427");
  });
});
