import type { Address } from "@nb/commerce/account";

/** How the customer signs in. OTP = one-time code sent to the e-mail address (passwordless). */
type AuthProvider = "password" | "google" | "otp";

export interface MarketingPreferences {
  email: boolean;
  sms: boolean;
  push: boolean;
}

/** A Shop customer (individual consumer) or a store operator (back office). */
export interface Customer {
  id: string;
  name: string;
  /** Lower-case, unique. */
  email: string;
  phone: string;
  /** PBKDF2 hash (`salt:hash`), null for Google or passwordless accounts. */
  passwordHash: string | null;
  authProvider: AuthProvider;
  addresses: Address[];
  defaultAddressId: string | null;
  marketing: MarketingPreferences;
  /** ISO date (YYYY-MM-DD); used to confirm age-restricted purchases. */
  birthDate: string | null;
  /** Personal referral code ("EMMA-7F3K"): friends get a discount, the customer earns points. */
  referralCode: string;
  /** Code of the customer who referred this one. */
  referredBy: string | null;
  /** Store operator: may use the back office (/admin). */
  isOperator: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface CustomerSession {
  customerId: string;
  expiresAt: number;
}
