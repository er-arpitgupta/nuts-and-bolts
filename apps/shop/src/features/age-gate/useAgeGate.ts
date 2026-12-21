import { createElement, useState } from "react";
import { useCurrentCustomer } from "@/entities/customer";
import type { RetailProduct } from "@/entities/product";
import { AgeGateDialog } from "./AgeGateDialog";
import { ageStatus } from "./model/age-gate";
import { useAgeConfirmation } from "./model/session";

/**
 * Age check before an 18+ product goes in the cart. `request(action)` runs the action at once when
 * the shopper is verified, or after they confirm their age in the dialog (render `dialog`).
 * Customers whose birth date shows they are under 18 get `status: "underage"`.
 */
export function useAgeGate(product: Pick<RetailProduct, "ageRestricted">) {
  const customer = useCurrentCustomer();
  const confirmed = useAgeConfirmation((state) => state.confirmed);
  const [today] = useState(() => new Date());
  const [pending, setPending] = useState<{ action: () => void } | null>(null);
  const status = ageStatus({
    restricted: product.ageRestricted,
    birthDate: customer?.birthDate ?? null,
    confirmed,
    today,
  });

  const request = (action: () => void) => {
    if (status === "verified") action();
    else if (status === "required") setPending({ action });
  };

  const dialog = createElement(AgeGateDialog, {
    open: pending !== null,
    onClose: () => setPending(null),
    onConfirmed: () => {
      const next = pending;
      setPending(null);
      next?.action();
    },
  });

  return { status, request, dialog };
}
