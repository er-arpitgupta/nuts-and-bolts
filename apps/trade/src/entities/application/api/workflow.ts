import type { MessageKey } from "@nb/platform/i18n";
import { simulateLatency } from "@nb/platform/lib/async";
import { createDocumentNumber, createId } from "@nb/platform/lib/id";
import { hashPassword, normalizeEmail } from "@nb/commerce/account";
import { notify } from "@/entities/notification";
import { newUserRecord } from "@/entities/user/api/auth";
import { findUserByEmail, generateTemporaryPassword } from "@/entities/user/model/rules";
import { useAccountsStore } from "@/entities/user/model/store";
import type { Address, Company, PaymentTerms, User } from "@/entities/user/model/types";
import {
  billingAddressOf,
  creditLimitError,
  findApplication,
  latestApplicationFor,
  normalizeWebsite,
  validateApplication,
  type ApplicationErrors,
} from "../model/rules";
import { getApplication, useApplicationStore } from "../model/store";
import type { AccountManager, ApplicationInput, TradeApplication } from "../model/types";

/**
 * Trade-account application workflow, as a backend would expose it: businesses apply, the store
 * operator (super admin) is notified and approves (opening the company account with its first
 * administrator) or rejects with a reason. Applicants follow the status with email + reference.
 */

type SubmitResult =
  { ok: true; application: TradeApplication } | { ok: false; fieldErrors: ApplicationErrors };

type DecisionResult =
  { ok: true; application: TradeApplication } | { ok: false; error: MessageKey };

interface ApprovalInput {
  paymentTerms: PaymentTerms;
  creditLimit: number;
  accountManager: AccountManager;
}

export type ApprovalResult =
  | {
      ok: true;
      application: TradeApplication;
      company: Company;
      user: User;
      /** Shown once to the operator, who shares it with the new administrator. */
      temporaryPassword: string;
    }
  | { ok: false; error: MessageKey };

const operators = () =>
  useAccountsStore
    .getState()
    .users.filter((user) => user.isSuperAdmin && user.isActive)
    .map((user) => user.id);

export const applicationPath = (application: Pick<TradeApplication, "id">) =>
  `/admin/applications/${application.id}`;

/** The stored application for a valid form (ids and the reference are passed in). */
export function buildApplication(
  input: ApplicationInput,
  { id, reference, now }: { id: string; reference: string; now: Date }
): TradeApplication {
  return {
    id,
    reference,
    status: "pending",
    company: {
      legalName: input.legalName.trim(),
      tradingName: input.tradingName.trim(),
      taxId: input.taxId.trim().toUpperCase(),
      industry: input.industry || "other",
      website: normalizeWebsite(input.website) ?? "",
      employees: input.employees || "1-9",
      monthlySpend: input.monthlySpend || "lt-1k",
    },
    contact: {
      name: input.contactName.trim(),
      jobTitle: input.jobTitle.trim(),
      email: normalizeEmail(input.email),
      phone: input.phone.trim(),
    },
    billingAddress: billingAddressOf(input),
    requestedTerms: input.requestedTerms,
    referral: input.referral || null,
    message: input.message.trim(),
    submittedAt: now.toISOString(),
    updatedAt: now.toISOString(),
    decision: null,
  };
}

/** Validates and stores an application, then notifies the store operators. */
export async function submitApplication(
  input: ApplicationInput,
  now: Date = new Date()
): Promise<SubmitResult> {
  const fieldErrors = validateApplication(input);
  if (!fieldErrors.email) {
    const { applications } = useApplicationStore.getState();
    if (findUserByEmail(useAccountsStore.getState().users, input.email))
      fieldErrors.email = "validation.emailTaken";
    else if (latestApplicationFor(applications, input.email)?.status === "pending")
      fieldErrors.email = "apply.errors.pending";
  }
  if (Object.keys(fieldErrors).length) return { ok: false, fieldErrors };

  await simulateLatency();
  const taken = useApplicationStore.getState().applications.map((item) => item.reference);
  const application = buildApplication(input, {
    id: createId("app"),
    reference: createDocumentNumber("APP", taken, now),
    now,
  });
  useApplicationStore.getState().add(application);
  notify(
    operators(),
    "application_submitted",
    { reference: application.reference, company: application.company.legalName },
    applicationPath(application)
  );
  return { ok: true, application };
}

/** Status lookup for applicants: the email and the reference must both match. */
export async function checkApplicationStatus(
  email: string,
  reference: string
): Promise<TradeApplication | null> {
  await simulateLatency(400);
  return findApplication(useApplicationStore.getState().applications, email, reference);
}

/**
 * Why an email without an account cannot sign in yet: its latest trade-account application is
 * still being reviewed, or was not approved (null when neither applies).
 */
export function applicationSignInError(email: string): MessageKey | null {
  if (findUserByEmail(useAccountsStore.getState().users, email)) return null;
  const latest = latestApplicationFor(useApplicationStore.getState().applications, email);
  if (latest?.status === "pending") return "auth.applicationPending";
  if (latest?.status === "rejected") return "auth.applicationRejected";
  return null;
}

const decidable = (actor: User, application: TradeApplication | null) =>
  Boolean(actor.isSuperAdmin && actor.isActive && application?.status === "pending");

/**
 * Opens the trade account: a company with the agreed terms, credit line and account manager, and
 * its first administrator (the applicant) with a temporary password.
 */
export async function approveApplication(
  actor: User,
  applicationId: string,
  input: ApprovalInput
): Promise<ApprovalResult> {
  const application = getApplication(applicationId);
  if (!application || !decidable(actor, application))
    return { ok: false, error: "apply.admin.errors.notAllowed" };
  const limitError = creditLimitError(input.paymentTerms, input.creditLimit);
  if (limitError) return { ok: false, error: limitError };
  if (findUserByEmail(useAccountsStore.getState().users, application.contact.email))
    return { ok: false, error: "validation.emailTaken" };

  await simulateLatency();
  const now = new Date().toISOString();
  const creditLimit =
    input.paymentTerms === "PREPAID" ? 0 : Math.round(input.creditLimit * 100) / 100;
  const company: Company = {
    id: createId("co"),
    name: application.company.legalName,
    taxId: application.company.taxId,
    paymentTerms: input.paymentTerms,
    creditLimit,
    poRequired: false,
    taxExempt: false,
    accountManager: input.accountManager,
    createdAt: now,
  };
  const address: Address = { id: createId("addr"), ...application.billingAddress };
  const temporaryPassword = generateTemporaryPassword();
  const user = newUserRecord({
    name: application.contact.name,
    email: application.contact.email,
    companyId: company.id,
    role: "admin",
    jobTitle: application.contact.jobTitle,
    phone: application.contact.phone,
    passwordHash: await hashPassword(temporaryPassword),
    addresses: [address],
    defaultShippingId: address.id,
    defaultBillingId: address.id,
  });
  const accounts = useAccountsStore.getState();
  accounts.addCompany(company);
  accounts.addUser(user);
  useApplicationStore.getState().update(applicationId, (current) => ({
    ...current,
    status: "approved",
    decision: {
      outcome: "approved",
      decidedAt: now,
      decidedBy: actor.name,
      companyId: company.id,
      userId: user.id,
      paymentTerms: input.paymentTerms,
      creditLimit,
      accountManager: input.accountManager,
    },
  }));
  notify([user.id], "welcome", {}, "/");
  return {
    ok: true,
    application: getApplication(applicationId)!,
    company,
    user,
    temporaryPassword,
  };
}

/** Declines an application; the reason is shown to the applicant on the status page. */
export async function rejectApplication(
  actor: User,
  applicationId: string,
  reason: string
): Promise<DecisionResult> {
  const application = getApplication(applicationId);
  if (!application || !decidable(actor, application))
    return { ok: false, error: "apply.admin.errors.notAllowed" };
  if (!reason.trim()) return { ok: false, error: "apply.admin.errors.reasonRequired" };
  await simulateLatency();
  useApplicationStore.getState().update(applicationId, (current) => ({
    ...current,
    status: "rejected",
    decision: {
      outcome: "rejected",
      decidedAt: new Date().toISOString(),
      decidedBy: actor.name,
      reason: reason.trim(),
    },
  }));
  return { ok: true, application: getApplication(applicationId)! };
}
