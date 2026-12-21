/** Carriers offered when the store operator marks an order as shipped (brand names, not translated). */
export const CARRIERS = ["UPS", "FedEx", "DHL", "USPS", "Canada Post", "Purolator"] as const;

export const TRACKING_MAX_LENGTH = 40;

export type FulfilmentAction = "ship" | "deliver";

/** Field errors for the "Mark as shipped" form (i18n keys), empty when valid. */
export function validateTracking(
  carrier: string,
  number: string
): { carrier?: "validation.required"; number?: "validation.required" | "validation.tooLong" } {
  const errors: ReturnType<typeof validateTracking> = {};
  if (!carrier.trim()) errors.carrier = "validation.required";
  const trimmed = number.trim();
  if (!trimmed) errors.number = "validation.required";
  else if (trimmed.length > TRACKING_MAX_LENGTH) errors.number = "validation.tooLong";
  return errors;
}
