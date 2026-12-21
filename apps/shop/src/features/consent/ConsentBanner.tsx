import { lazy, Suspense } from "react";
import { useConsentStore } from "@/entities/consent";

const ConsentBannerView = lazy(() => import("./ConsentBannerView"));

/**
 * GDPR cookie banner, shown until the visitor decides (and again from the footer's "Cookie
 * settings"). Only this check is in the start-up bundle: the banner, its settings dialog and the
 * consent log load when a choice is needed, so returning visitors never download them.
 */
export function ConsentBanner() {
  const pending = useConsentStore((state) => state.decidedAt === null);
  if (!pending) return null;
  return (
    <Suspense fallback={null}>
      <ConsentBannerView />
    </Suspense>
  );
}
