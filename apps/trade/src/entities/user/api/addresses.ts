import { createId } from "@nb/platform/lib/id";
import { useAccountsStore } from "../model/store";
import type { Address, AddressInput } from "../model/types";

/** Address book of one user. The first address becomes the default shipping and billing address. */

export function addAddress(userId: string, input: AddressInput): Address {
  const address: Address = { ...input, id: createId("addr") };
  useAccountsStore.getState().updateUser(userId, (user) => ({
    ...user,
    addresses: [...user.addresses, address],
    defaultShippingId: user.defaultShippingId ?? address.id,
    defaultBillingId: user.defaultBillingId ?? address.id,
  }));
  return address;
}

export function updateAddress(userId: string, addressId: string, input: AddressInput): void {
  useAccountsStore.getState().updateUser(userId, (user) => ({
    ...user,
    addresses: user.addresses.map((address) =>
      address.id === addressId ? { ...input, id: addressId } : address
    ),
  }));
}

export function removeAddress(userId: string, addressId: string): void {
  useAccountsStore.getState().updateUser(userId, (user) => {
    const addresses = user.addresses.filter((address) => address.id !== addressId);
    const fallback = addresses[0]?.id ?? null;
    return {
      ...user,
      addresses,
      defaultShippingId: user.defaultShippingId === addressId ? fallback : user.defaultShippingId,
      defaultBillingId: user.defaultBillingId === addressId ? fallback : user.defaultBillingId,
    };
  });
}

export function setDefaultAddress(
  userId: string,
  kind: "shipping" | "billing",
  addressId: string
): void {
  useAccountsStore.getState().updateUser(userId, (user) => ({
    ...user,
    [kind === "shipping" ? "defaultShippingId" : "defaultBillingId"]: addressId,
  }));
}
