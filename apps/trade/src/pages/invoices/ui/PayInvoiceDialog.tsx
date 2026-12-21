import { useState } from "react";
import { CreditCard, Landmark, Lock } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { simulateLatency } from "@nb/platform/lib/async";
import { Alert, Button, Dialog, Money, Radio, toast } from "@nb/ui";
import { markInvoicePaid, type Invoice } from "@/entities/invoice";
import { notify } from "@/entities/notification";
import { useCurrentUser } from "@/entities/user";

type Method = "card" | "ach";

/** Demo payment of an open or overdue invoice: marks it paid and notifies the buyer and the payer. */
export function PayInvoiceDialog({
  open,
  invoice,
  onClose,
}: {
  open: boolean;
  invoice: Invoice;
  onClose: () => void;
}) {
  const { t, formatMoney } = useI18n();
  const user = useCurrentUser();
  const [method, setMethod] = useState<Method>("card");
  const [busy, setBusy] = useState(false);

  const pay = async () => {
    setBusy(true);
    await simulateLatency(600);
    markInvoicePaid(invoice.id);
    notify(
      [invoice.userId, user?.id],
      "invoice_paid",
      { invoice: invoice.number },
      `/account/invoices/${invoice.id}`
    );
    setBusy(false);
    toast.success(t("invoices.pay.done", { number: invoice.number }), {
      description: t("invoices.pay.doneBody"),
    });
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      size="sm"
      title={t("invoices.pay.title", { number: invoice.number })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button icon={<Lock />} loading={busy} onClick={() => void pay()}>
            {t("invoices.pay.confirm", {
              amount: formatMoney(invoice.amount, { currency: "USD" }),
            })}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between rounded-xl bg-surface-2 px-4 py-3">
          <span className="text-sm text-fg-muted">{t("invoices.pay.amount")}</span>
          <Money value={invoice.amount} currency="USD" className="text-2xl font-semibold text-fg" />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium text-fg">{t("invoices.pay.method")}</legend>
          {(
            [
              ["card", CreditCard, "invoices.pay.card"],
              ["ach", Landmark, "invoices.pay.ach"],
            ] as const
          ).map(([value, Icon, label]) => (
            <div
              key={value}
              className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors has-checked:border-primary has-checked:bg-primary-soft/40"
            >
              <Radio
                name="pay-method"
                value={value}
                checked={method === value}
                onChange={() => setMethod(value)}
                label={
                  <span className="flex items-center gap-2">
                    <Icon className="size-4 text-fg-subtle" aria-hidden="true" />
                    {t(label)}
                  </span>
                }
              />
            </div>
          ))}
        </fieldset>
        <Alert tone="info">{t("invoices.pay.body")}</Alert>
      </div>
    </Dialog>
  );
}
