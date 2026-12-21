import { describe, expect, it } from "vitest";
import { useI18nStore } from "@nb/platform/i18n";
import { APPLICATION_FIELDS, EMPTY_APPLICATION, validateApplication } from "@/entities/application";
import { FIELD_LABELS, orderedErrors } from "./application-form";

describe("application form", () => {
  it("lists errors in form order, so the first one is the field to focus", () => {
    expect(
      orderedErrors({ acceptedTerms: "auth.register.termsRequired", email: "validation.email" })
    ).toEqual([
      { field: "email", error: "validation.email" },
      { field: "acceptedTerms", error: "auth.register.termsRequired" },
    ]);
    expect(orderedErrors({})).toEqual([]);
    expect(orderedErrors(validateApplication(EMPTY_APPLICATION))[0].field).toBe("legalName");
  });

  it("has a translated label for every field", () => {
    const { messages } = useI18nStore.getState();
    for (const field of APPLICATION_FIELDS) expect(messages).toHaveProperty([FIELD_LABELS[field]]);
  });
});
