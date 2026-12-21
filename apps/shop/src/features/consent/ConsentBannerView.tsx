import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import { Cookie } from "lucide-react";
import { Trans, useI18n } from "@nb/platform/i18n";
import { Button, toast } from "@nb/ui";
import type { ConsentChoices, ConsentMethod } from "@/entities/consent";
import { decideConsent } from "@/entities/consent/model/log";

const loadDialog = () => import("./ConsentDialog");
const ConsentDialog = lazy(loadDialog);

const DECIDED_MESSAGE = {
  accept_all: "consent.accepted",
  reject_all: "consent.rejected",
  custom: "consent.saved",
} as const;

/** After the banner closes, keyboard focus continues at the page content instead of <body>. */
function focusMain() {
  requestAnimationFrame(() => document.getElementById("main")?.focus({ preventScroll: true }));
}

/**
 * The cookie banner itself (see ConsentBanner): a non-modal bottom sheet above the mobile tab bar.
 * Accept all and reject all are equally prominent; "Customise" opens the per-category dialog,
 * which is loaded on demand.
 */
export default function ConsentBannerView() {
  const { t } = useI18n();
  const [customising, setCustomising] = useState(false);
  const [dialogLoaded, setDialogLoaded] = useState(false);
  const regionRef = useRef<HTMLElement>(null);
  const titleId = useId();
  const bodyId = useId();

  // Bring keyboard and screen-reader users to the choice when the banner appears, unless they are
  // already doing something else on the page.
  useEffect(() => {
    const active = document.activeElement;
    if (!active || active === document.body || active.closest("footer"))
      regionRef.current?.focus({ preventScroll: true });
  }, []);

  const decide = (method: ConsentMethod, choices?: ConsentChoices) => {
    const hadFocus = customising || Boolean(regionRef.current?.contains(document.activeElement));
    decideConsent(method, choices);
    setCustomising(false);
    toast.success(t(DECIDED_MESSAGE[method]));
    if (hadFocus) focusMain();
  };

  const customise = () => {
    setDialogLoaded(true);
    setCustomising(true);
  };

  return (
    <section
      ref={regionRef}
      tabIndex={-1}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      className="fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-4xl animate-fade-up rounded-2xl border border-border bg-surface p-4 shadow-pop focus:outline-none sm:inset-x-6 sm:p-5 md:bottom-5 print:hidden"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-6">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className="hidden size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-soft-fg sm:grid"
            aria-hidden="true"
          >
            <Cookie className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-fg">
              {t("consent.title")}
            </h2>
            <p id={bodyId} className="mt-1 text-sm text-fg-muted">
              <Trans
                k="consent.body"
                tags={{
                  policy: (children) => (
                    <Link
                      to="/policies/cookies"
                      className="font-medium text-primary underline underline-offset-4"
                    >
                      {children}
                    </Link>
                  ),
                }}
              />
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 md:flex md:shrink-0">
          <Button
            variant="secondary"
            className="px-2 sm:px-4"
            aria-haspopup="dialog"
            onPointerEnter={() => void loadDialog()}
            onFocus={() => void loadDialog()}
            onClick={customise}
          >
            {t("consent.customise")}
          </Button>
          <Button className="px-2 sm:px-4" onClick={() => decide("reject_all")}>
            {t("consent.rejectAll")}
          </Button>
          <Button className="px-2 sm:px-4" onClick={() => decide("accept_all")}>
            {t("consent.acceptAll")}
          </Button>
        </div>
      </div>
      {dialogLoaded && (
        <Suspense fallback={null}>
          <ConsentDialog
            open={customising}
            onClose={() => setCustomising(false)}
            onDecide={decide}
          />
        </Suspense>
      )}
    </section>
  );
}
