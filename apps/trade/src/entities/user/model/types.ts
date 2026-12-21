import type { Address } from "@nb/commerce/account";

export type { Address, AddressInput } from "@nb/commerce/account";
export type Role = "buyer" | "approver" | "admin";
export type PaymentTerms = "NET30" | "NET60" | "PREPAID";

export interface Company {
  id: string;
  name: string;
  taxId: string;
  paymentTerms: PaymentTerms;
  /** Credit line in USD for "on account" orders. */
  creditLimit: number;
  /** A purchase-order number is mandatory at checkout. */
  poRequired: boolean;
  taxExempt: boolean;
  accountManager: { name: string; email: string; phone: string };
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  /**
   * PBKDF2 hash (`salt:hash`), or null for accounts that have no password yet (imported legacy
   * accounts and former Google sign-ins): they must set one through a password reset.
   */
  passwordHash: string | null;
  companyId: string;
  role: Role;
  /** Back-office operator of the store: manages all users, quotes and orders. */
  isSuperAdmin: boolean;
  isActive: boolean;
  jobTitle: string;
  phone: string;
  /** Orders above this total (USD) need approval; null = no limit. */
  orderLimit: number | null;
  addresses: Address[];
  defaultShippingId: string | null;
  defaultBillingId: string | null;
  preferredBranchId: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface Session {
  userId: string;
  expiresAt: number;
}

export type Permission =
  | "placeOrders"
  | "approveOrders"
  | "viewCompanyOrders"
  | "manageCompanyUsers"
  | "manageCompany"
  | "manageAllUsers"
  | "manageQuotes"
  | "manageAllOrders";
