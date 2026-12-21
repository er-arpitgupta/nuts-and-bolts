import { Navigate, useParams } from "react-router";
import { Spinner } from "@nb/ui";

/** Old order links (/my-orders/:n) point at the imported legacy order. */
export function LegacyOrderRedirect() {
  const { orderNumber } = useParams();
  return <Navigate to={`/account/orders/LEG-${orderNumber}`} replace />;
}

export function PageFallback() {
  return (
    <div className="grid min-h-[50dvh] place-items-center">
      <Spinner className="size-6 text-primary" />
    </div>
  );
}
