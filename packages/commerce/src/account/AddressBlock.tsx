import type { Address } from "./address";

/** Postal address as a block of lines. */
export function AddressBlock({
  address,
  className,
}: {
  address: Address | null | undefined;
  className?: string;
}) {
  if (!address) return null;
  return (
    <address className={className ?? "text-sm leading-6 text-fg-muted not-italic"}>
      <span className="block font-medium text-fg">{address.name}</span>
      {address.company && <span className="block">{address.company}</span>}
      <span className="block">{[address.line1, address.line2].filter(Boolean).join(", ")}</span>
      <span className="block">
        {[address.city, [address.region, address.postalCode].filter(Boolean).join(" ")]
          .filter(Boolean)
          .join(", ")}
      </span>
      <span className="block">{address.country}</span>
      {address.phone && <span className="block tabular-nums">{address.phone}</span>}
    </address>
  );
}
