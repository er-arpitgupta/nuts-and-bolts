import type { MessageKey } from "@nb/platform/i18n";
import { isValidPhone } from "./validation";

export interface Address {
  id: string;
  label: string;
  name: string;
  company: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  phone: string;
}

export type AddressInput = Omit<Address, "id">;

export const EMPTY_ADDRESS: AddressInput = {
  label: "",
  name: "",
  company: "",
  line1: "",
  line2: "",
  city: "",
  region: "",
  postalCode: "",
  country: "US",
  phone: "",
};

export function validateAddress(
  address: Partial<AddressInput>
): Partial<Record<keyof AddressInput, MessageKey>> {
  const errors: Partial<Record<keyof AddressInput, MessageKey>> = {};
  const required: Array<keyof AddressInput> = ["name", "line1", "city", "postalCode", "country"];
  for (const field of required)
    if (!String(address[field] ?? "").trim()) errors[field] = "validation.required";
  if (!isValidPhone(address.phone)) errors.phone = "validation.phone";
  return errors;
}

/** One-line address: "12 Main St, Suite 4, Austin, TX 73301, US". */
export function formatAddress(address: Partial<Address> | null | undefined): string {
  if (!address) return "";
  const cityLine = [address.city, [address.region, address.postalCode].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ");
  return [address.line1, address.line2, cityLine, address.country].filter(Boolean).join(", ");
}
