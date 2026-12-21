import { useState } from "react";
import { Wallet } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useIsDesktop } from "@nb/platform/hooks/useMediaQuery";
import { cn } from "@nb/platform/lib/cn";
import { countryName, type AddressInput } from "@nb/commerce/account";
import { AddressBlock } from "@nb/commerce/account/ui";
import { Button, Dialog } from "@nb/ui";
import { EXPRESS_WALLETS, type ExpressWallet } from "./payment-rules";

export interface ExpressContact {
  name: string;
  email: string;
  phone: string;
  address: AddressInput;
}

export interface ExpressResult extends ExpressContact {
  wallet: ExpressWallet;
}

const WALLET_STYLE: Record<ExpressWallet, string> = {
  apple_pay: "border-fg bg-fg text-bg hover:opacity-90",
  google_pay: "border-border-strong bg-surface text-fg hover:bg-surface-2",
  paypal: "border-info/40 bg-info-soft text-info hover:border-info",
};

/**
 * Apple Pay, Google Pay and PayPal buttons. The wallet sheet is simulated: it shares the
 * wallet's contact details and address, and checkout jumps straight to the review step.
 */
export function ExpressCheckout({
  contact,
  onComplete,
  className,
}: {
  /** What the wallet would share (the customer's details, or demo data for guests). */
  contact: ExpressContact;
  onComplete: (result: ExpressResult) => void;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const desktop = useIsDesktop();
  const [wallet, setWallet] = useState<ExpressWallet | null>(null);
  const [busy, setBusy] = useState(false);
  const name = (method: ExpressWallet) => t(`payments.method.${method}`);

  const confirm = () => {
    if (!wallet) return;
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      setWallet(null);
      onComplete({ ...contact, wallet });
    }, 650);
  };

  return (
    <section aria-labelledby="express-title" className={className}>
      <h2 id="express-title" className="mb-3 text-sm font-semibold text-fg">
        {t("payments.express.title")}
      </h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {EXPRESS_WALLETS.map((method) => (
          <button
            key={method}
            type="button"
            onClick={() => setWallet(method)}
            aria-label={t("payments.express.payWith", { method: name(method) })}
            className={cn(
              "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-[opacity,background-color,border-color] active:scale-[0.99]",
              WALLET_STYLE[method]
            )}
          >
            <Wallet className="size-4" aria-hidden="true" />
            {name(method)}
          </button>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-3 text-xs font-medium text-fg-subtle uppercase before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        {t("payments.express.or")}
      </p>

      <Dialog
        open={wallet !== null}
        onClose={() => !busy && setWallet(null)}
        variant={desktop ? "modal" : "sheet"}
        size="sm"
        title={wallet ? name(wallet) : ""}
        description={wallet ? t("payments.express.sheetBody", { method: name(wallet) }) : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWallet(null)} disabled={busy}>
              {t("common.cancel")}
            </Button>
            <Button onClick={confirm} loading={busy}>
              {wallet ? t("payments.express.continue", { method: name(wallet) }) : null}
            </Button>
          </>
        }
      >
        <dl className="flex flex-col gap-4 text-sm">
          <div>
            <dt className="text-xs font-medium tracking-wide text-fg-subtle uppercase">
              {t("payments.express.contact")}
            </dt>
            <dd className="mt-1 text-fg">
              <span className="block font-medium">{contact.name}</span>
              <span className="block text-fg-muted">{contact.email}</span>
              {contact.phone && (
                <span className="block text-fg-muted tabular-nums">{contact.phone}</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium tracking-wide text-fg-subtle uppercase">
              {t("payments.express.shipTo")}
            </dt>
            <dd className="mt-1">
              <AddressBlock
                address={{
                  ...contact.address,
                  id: "express",
                  country: countryName(contact.address.country, locale),
                }}
              />
            </dd>
          </div>
        </dl>
      </Dialog>
    </section>
  );
}
