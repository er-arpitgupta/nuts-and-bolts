import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  APPLICATION_FIELDS,
  EMPTY_APPLICATION,
  MESSAGE_MAX_LENGTH,
  billingAddressOf,
  creditLimitError,
  employeeBandLabel,
  findApplication,
  isValidReference,
  isValidTaxId,
  latestApplicationFor,
  normalizeReference,
  normalizeWebsite,
  spendBandLabel,
  suggestedCreditLimit,
  validateApplication,
} from "./rules";
import {
  getApplication,
  useApplication,
  useApplicationStore,
  useApplications,
  usePendingApplicationCount,
} from "./store";
import type { ApplicationInput } from "./types";
import { VALID_APPLICATION, applicationRecord as application } from "@/test/applications";

describe("application rules", () => {
  it("accepts a complete application", () => {
    expect(validateApplication(VALID_APPLICATION)).toEqual({});
  });

  it("flags every missing required field, in form order", () => {
    const errors = validateApplication(EMPTY_APPLICATION);
    expect(Object.keys(errors)).toEqual(APPLICATION_FIELDS.filter((field) => field in errors));
    expect(errors).toMatchObject({
      legalName: "validation.required",
      taxId: "validation.required",
      industry: "validation.required",
      employees: "validation.required",
      monthlySpend: "validation.required",
      contactName: "validation.required",
      jobTitle: "validation.required",
      email: "validation.required",
      phone: "validation.required",
      line1: "validation.required",
      city: "validation.required",
      postalCode: "validation.required",
      acceptedTerms: "auth.register.termsRequired",
    });
    // Optional fields stay valid when empty.
    expect(errors).not.toHaveProperty("tradingName");
    expect(errors).not.toHaveProperty("website");
    expect(errors).not.toHaveProperty("referral");
    expect(errors).not.toHaveProperty("message");
  });

  it("checks formats and lengths", () => {
    const errors = validateApplication({
      ...VALID_APPLICATION,
      tradingName: "x".repeat(200),
      taxId: "ABCD",
      website: "ftp://files.example",
      email: "maria@",
      phone: "12",
      referral: "billboard" as ApplicationInput["referral"],
      requestedTerms: "NET90" as ApplicationInput["requestedTerms"],
      message: "x".repeat(MESSAGE_MAX_LENGTH + 1),
    });
    expect(errors).toEqual({
      tradingName: "validation.tooLong",
      taxId: "apply.errors.taxId",
      website: "apply.errors.website",
      email: "validation.email",
      phone: "validation.phone",
      requestedTerms: "validation.required",
      referral: "validation.required",
      message: "validation.tooLong",
    });
  });

  it("recognises tax and VAT numbers", () => {
    expect(isValidTaxId("12-3456789")).toBe(true);
    expect(isValidTaxId(" DE123456789 ")).toBe(true);
    expect(isValidTaxId("GB 123 4567 89")).toBe(true);
    expect(isValidTaxId("ABCDEFG")).toBe(false);
    expect(isValidTaxId("12")).toBe(false);
    expect(isValidTaxId("12#456789")).toBe(false);
  });

  it("normalises websites to public http(s) addresses", () => {
    expect(normalizeWebsite("")).toBe("");
    expect(normalizeWebsite(" acme.example ")).toBe("https://acme.example");
    expect(normalizeWebsite("http://shop.acme.example/")).toBe("http://shop.acme.example");
    expect(normalizeWebsite("https://acme.example/about")).toBe("https://acme.example/about");
    expect(normalizeWebsite("javascript:alert(1)")).toBeNull();
    expect(normalizeWebsite("mailto:sales@acme.example")).toBeNull();
    expect(normalizeWebsite("localhost")).toBeNull();
    expect(normalizeWebsite("http://")).toBeNull();
  });

  it("stores the billing address for the company and its contact", () => {
    expect(billingAddressOf({ ...VALID_APPLICATION, line2: "  Suite 4 " })).toEqual({
      label: "",
      name: "Maria Lopez",
      company: "Harbor View Hotels LLC",
      line1: "1 Bay Street",
      line2: "Suite 4",
      city: "San Francisco",
      region: "CA",
      postalCode: "94105",
      country: "US",
      phone: "+1 415 555 0100",
    });
  });

  it("validates and normalises references", () => {
    expect(normalizeReference(" app-261217-0042 ")).toBe("APP-261217-0042");
    expect(isValidReference("app-261217-0042")).toBe(true);
    expect(isValidReference("APP-SEED-4001")).toBe(true);
    expect(isValidReference("ORD-261217-0042")).toBe(false);
    expect(isValidReference("APP-0042")).toBe(false);
  });

  it("finds an application only when the email and the reference both match", () => {
    const list = [application()];
    expect(findApplication(list, " MARIA@harborview.example", "app-261217-0042")).toBe(list[0]);
    expect(findApplication(list, "someone@else.example", "APP-261217-0042")).toBeNull();
    expect(findApplication(list, "maria@harborview.example", "APP-261217-0043")).toBeNull();
  });

  it("picks the most recent application for an email", () => {
    const older = application({
      id: "old",
      status: "rejected",
      submittedAt: "2026-01-01T00:00:00Z",
    });
    const newer = application({ id: "new", submittedAt: "2026-06-01T00:00:00Z" });
    expect(latestApplicationFor([older, newer], "Maria@HarborView.example")?.id).toBe("new");
    expect(latestApplicationFor([older, newer], "nobody@example.com")).toBeNull();
  });

  it("suggests a credit line from the expected spend, none for prepaid accounts", () => {
    expect(suggestedCreditLimit("PREPAID", "100k+")).toBe(0);
    expect(suggestedCreditLimit("NET30", "lt-1k")).toBe(2_500);
    expect(suggestedCreditLimit("NET60", "5k-25k")).toBe(50_000);
  });

  it("requires a credit limit for net terms", () => {
    expect(creditLimitError("PREPAID", 0)).toBeNull();
    expect(creditLimitError("NET30", 5_000)).toBeNull();
    expect(creditLimitError("NET30", 0)).toBe("apply.admin.errors.creditRequired");
    expect(creditLimitError("NET60", -1)).toBe("validation.number");
    expect(creditLimitError("NET60", Number.NaN)).toBe("validation.number");
    expect(creditLimitError("NET60", 20_000_000)).toBe("validation.number");
  });

  it("labels employee and spend bands", () => {
    const t = (key: string, values?: Record<string, unknown>) =>
      `${key}:${JSON.stringify(values ?? {})}`;
    const usd = (amount: number) => `$${amount}`;
    expect(employeeBandLabel("10-49", t)).toBe('apply.range.between:{"min":10,"max":49}');
    expect(employeeBandLabel("1000+", t)).toBe('apply.range.atLeast:{"min":1000}');
    expect(employeeBandLabel("huge", t)).toBe("huge");
    expect(spendBandLabel("lt-1k", t, usd)).toBe('apply.range.under:{"max":"$1000"}');
    expect(spendBandLabel("5k-25k", t, usd)).toBe(
      'apply.range.between:{"min":"$5000","max":"$25000"}'
    );
    expect(spendBandLabel("100k+", t, usd)).toBe('apply.range.atLeast:{"min":"$100000"}');
    expect(spendBandLabel("unknown", t, usd)).toBe("unknown");
  });
});

describe("application store", () => {
  it("adds applications newest first and updates them with a timestamp", () => {
    const store = useApplicationStore.getState();
    store.add(application({ id: "a" }));
    store.add(application({ id: "b", status: "approved" }));
    expect(useApplicationStore.getState().applications.map((item) => item.id)).toEqual(["b", "a"]);

    useApplicationStore.getState().update("a", (current) => ({ ...current, status: "rejected" }));
    const updated = getApplication("a");
    expect(updated?.status).toBe("rejected");
    expect(updated?.updatedAt).not.toBe("2026-12-17T10:00:00.000Z");
    expect(getApplication("b")?.status).toBe("approved");
    expect(getApplication("missing")).toBeNull();
  });

  it("exposes applications, one application and the pending count to components", () => {
    const { result } = renderHook(() => ({
      all: useApplications(),
      one: useApplication("a"),
      none: useApplication(undefined),
      pending: usePendingApplicationCount(),
      hidden: usePendingApplicationCount(false),
    }));
    expect(result.current).toEqual({ all: [], one: null, none: null, pending: 0, hidden: 0 });

    act(() => {
      useApplicationStore.getState().add(application({ id: "a" }));
      useApplicationStore.getState().add(application({ id: "b", status: "rejected" }));
    });
    expect(result.current.all).toHaveLength(2);
    expect(result.current.one?.id).toBe("a");
    expect(result.current.pending).toBe(1);
    expect(result.current.hidden).toBe(0);
  });
});
