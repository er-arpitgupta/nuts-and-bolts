import { describe, expect, it } from "vitest";
import { hashPassword } from "@nb/commerce/account";
import { useNotificationStore } from "@nb/commerce/notification";
import { login, newUserRecord } from "@/entities/user/api/auth";
import { useAccountsStore } from "@/entities/user/model/store";
import type { User } from "@/entities/user/model/types";
import { EMPTY_APPLICATION } from "../model/rules";
import { useApplicationStore } from "../model/store";
import { ACCOUNT_MANAGERS } from "../model/types";
import { VALID_APPLICATION, applicationRecord } from "@/test/applications";
import {
  applicationPath,
  applicationSignInError,
  approveApplication,
  buildApplication,
  checkApplicationStatus,
  rejectApplication,
  submitApplication,
} from "./workflow";

async function seedAccounts() {
  const operator = newUserRecord({
    id: "op",
    name: "Olivia Operator",
    email: "ops@store.example",
    companyId: "store",
    role: "admin",
    isSuperAdmin: true,
  });
  const retired = newUserRecord({
    id: "op-old",
    name: "Retired Operator",
    email: "old-ops@store.example",
    companyId: "store",
    role: "admin",
    isSuperAdmin: true,
    isActive: false,
  });
  const buyer = newUserRecord({
    id: "buyer",
    name: "Bea Buyer",
    email: "bea@acme.example",
    companyId: "acme",
    passwordHash: await hashPassword("buyer1234"),
  });
  useAccountsStore.setState({ users: [operator, retired, buyer], companies: [] });
  return { operator, retired, buyer };
}

const notificationsOf = (userId: string) =>
  useNotificationStore.getState().notifications.filter((item) => item.userId === userId);

const NOW = new Date(2026, 11, 17, 9, 30);

describe("submitting an application", () => {
  it("rejects invalid forms with field errors", async () => {
    await seedAccounts();
    const result = await submitApplication(EMPTY_APPLICATION);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.legalName).toBe("validation.required");
    expect(useApplicationStore.getState().applications).toEqual([]);
  });

  it("refuses emails that already have an account or a pending application", async () => {
    await seedAccounts();
    expect(await submitApplication({ ...VALID_APPLICATION, email: "BEA@acme.example" })).toEqual({
      ok: false,
      fieldErrors: { email: "validation.emailTaken" },
    });

    useApplicationStore.getState().add(applicationRecord());
    expect(await submitApplication(VALID_APPLICATION)).toEqual({
      ok: false,
      fieldErrors: { email: "apply.errors.pending" },
    });
  });

  it("lets applicants apply again after a rejection", async () => {
    await seedAccounts();
    useApplicationStore.getState().add(applicationRecord({ status: "rejected" }));
    expect((await submitApplication(VALID_APPLICATION)).ok).toBe(true);
  });

  it("stores a normalised pending application and notifies active operators", async () => {
    const { operator, retired } = await seedAccounts();
    const result = await submitApplication(VALID_APPLICATION, NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const { application } = result;
    expect(application.reference).toMatch(/^APP-261217-\d{4}$/);
    expect(application).toMatchObject({
      status: "pending",
      company: {
        legalName: "Harbor View Hotels LLC",
        taxId: "12-3456789",
        website: "https://harborview.example",
      },
      contact: { email: "maria@harborview.example" },
      billingAddress: { country: "US", company: "Harbor View Hotels LLC" },
      referral: "trade-show",
      submittedAt: NOW.toISOString(),
      decision: null,
    });
    expect(useApplicationStore.getState().applications).toEqual([application]);

    expect(notificationsOf(operator.id)).toEqual([
      expect.objectContaining({
        type: "application_submitted",
        params: { reference: application.reference, company: "Harbor View Hotels LLC" },
        link: applicationPath(application),
      }),
    ]);
    expect(notificationsOf(retired.id)).toEqual([]);
  });

  it("fills defaults for optional choices", () => {
    const built = buildApplication(
      {
        ...VALID_APPLICATION,
        website: "",
        referral: "",
        industry: "",
        employees: "",
        monthlySpend: "",
      },
      { id: "x", reference: "APP-261217-0001", now: NOW }
    );
    expect(built.company).toMatchObject({
      website: "",
      industry: "other",
      employees: "1-9",
      monthlySpend: "lt-1k",
    });
    expect(built.referral).toBeNull();
  });
});

describe("following an application", () => {
  it("finds the status with the email and reference", async () => {
    useApplicationStore.getState().add(applicationRecord());
    expect((await checkApplicationStatus("maria@harborview.example", " app-261217-0042"))?.id).toBe(
      "app-1"
    );
    expect(await checkApplicationStatus("bea@acme.example", "APP-261217-0042")).toBeNull();
  });

  it("explains why an applicant cannot sign in yet", async () => {
    await seedAccounts();
    expect(applicationSignInError("maria@harborview.example")).toBeNull();

    useApplicationStore.getState().add(applicationRecord());
    expect(applicationSignInError("Maria@HarborView.example")).toBe("auth.applicationPending");

    useApplicationStore
      .getState()
      .update("app-1", (current) => ({ ...current, status: "rejected" }));
    expect(applicationSignInError("maria@harborview.example")).toBe("auth.applicationRejected");

    useApplicationStore
      .getState()
      .update("app-1", (current) => ({ ...current, status: "approved" }));
    expect(applicationSignInError("maria@harborview.example")).toBeNull();

    // Accounts take precedence (a wrong password is just a wrong password).
    useApplicationStore.getState().add(
      applicationRecord({
        id: "app-2",
        contact: { ...applicationRecord().contact, email: "bea@acme.example" },
      })
    );
    expect(applicationSignInError("bea@acme.example")).toBeNull();
  });
});

describe("deciding on an application", () => {
  const approval = {
    paymentTerms: "NET30" as const,
    creditLimit: 25_000.456,
    accountManager: ACCOUNT_MANAGERS[1],
  };

  it("only lets active store operators decide pending applications", async () => {
    const { operator, retired, buyer } = await seedAccounts();
    useApplicationStore.getState().add(applicationRecord());
    for (const actor of [retired, buyer] as User[]) {
      expect(await approveApplication(actor, "app-1", approval)).toEqual({
        ok: false,
        error: "apply.admin.errors.notAllowed",
      });
      expect(await rejectApplication(actor, "app-1", "No")).toEqual({
        ok: false,
        error: "apply.admin.errors.notAllowed",
      });
    }
    expect(await approveApplication(operator, "missing", approval)).toEqual({
      ok: false,
      error: "apply.admin.errors.notAllowed",
    });
  });

  it("opens the trade account with its first administrator", async () => {
    const { operator } = await seedAccounts();
    useApplicationStore.getState().add(applicationRecord());

    expect(await approveApplication(operator, "app-1", { ...approval, creditLimit: 0 })).toEqual({
      ok: false,
      error: "apply.admin.errors.creditRequired",
    });

    const result = await approveApplication(operator, "app-1", approval);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const { company, user, temporaryPassword, application } = result;
    expect(company).toMatchObject({
      name: "Harbor View Hotels LLC",
      taxId: "12-3456789",
      paymentTerms: "NET30",
      creditLimit: 25_000.46,
      accountManager: ACCOUNT_MANAGERS[1],
    });
    expect(user).toMatchObject({
      name: "Maria Lopez",
      email: "maria@harborview.example",
      companyId: company.id,
      role: "admin",
      jobTitle: "Purchasing manager",
    });
    expect(user.addresses).toHaveLength(1);
    expect(user.defaultBillingId).toBe(user.addresses[0].id);
    expect(user.defaultShippingId).toBe(user.addresses[0].id);
    expect(useAccountsStore.getState().companies).toContainEqual(company);
    expect(application).toMatchObject({
      status: "approved",
      decision: {
        outcome: "approved",
        decidedBy: "Olivia Operator",
        companyId: company.id,
        userId: user.id,
        creditLimit: 25_000.46,
      },
    });
    expect(notificationsOf(user.id).map((item) => item.type)).toEqual(["welcome"]);

    // The temporary password signs the new administrator in.
    expect(
      await login({ email: "maria@harborview.example", password: temporaryPassword })
    ).toMatchObject({ ok: true });

    // Decided applications cannot be decided again.
    expect(await approveApplication(operator, "app-1", approval)).toEqual({
      ok: false,
      error: "apply.admin.errors.notAllowed",
    });
  });

  it("opens prepaid accounts without a credit line", async () => {
    const { operator } = await seedAccounts();
    useApplicationStore.getState().add(applicationRecord());
    const result = await approveApplication(operator, "app-1", {
      ...approval,
      paymentTerms: "PREPAID",
      creditLimit: 0,
    });
    expect(result.ok && result.company.creditLimit).toBe(0);
  });

  it("does not open a second account for an email that has one", async () => {
    const { operator } = await seedAccounts();
    useApplicationStore.getState().add(
      applicationRecord({
        contact: { ...applicationRecord().contact, email: "bea@acme.example" },
      })
    );
    expect(await approveApplication(operator, "app-1", approval)).toEqual({
      ok: false,
      error: "validation.emailTaken",
    });
  });

  it("rejects with a reason the applicant can read", async () => {
    const { operator } = await seedAccounts();
    useApplicationStore.getState().add(applicationRecord());
    expect(await rejectApplication(operator, "app-1", "   ")).toEqual({
      ok: false,
      error: "apply.admin.errors.reasonRequired",
    });

    const result = await rejectApplication(operator, "app-1", "  We could not verify the tax ID. ");
    expect(result).toMatchObject({
      ok: true,
      application: {
        status: "rejected",
        decision: {
          outcome: "rejected",
          decidedBy: "Olivia Operator",
          reason: "We could not verify the tax ID.",
        },
      },
    });
    expect(applicationSignInError("maria@harborview.example")).toBe("auth.applicationRejected");
  });
});
