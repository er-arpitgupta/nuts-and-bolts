import { Printer } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { countryName, formatAddress } from "@nb/commerce/account";
import { Alert, Button, Dialog } from "@nb/ui";
import type { Order, ReturnRequest } from "@/entities/order";
import { RETURNS_CENTRE, barcodeBars, returnItems, returnLabelHtml } from "../model/label";

const print = (html: string) =>
  void import("@/features/order-receipt/receipt").then(({ printReceipt }) => printReceipt(html));

/** Simulated prepaid return label, with a print button. */
export function ReturnLabelDialog({
  request,
  order,
  open,
  onClose,
}: {
  request: ReturnRequest;
  order: Order | null;
  open: boolean;
  onClose: () => void;
}) {
  const i18n = useI18n();
  const { t, locale } = i18n;
  const from = order?.shippingAddress ?? order?.billingAddress ?? null;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("returns.label.title", { number: request.number })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.close")}
          </Button>
          <Button
            icon={<Printer aria-hidden="true" />}
            onClick={() => print(returnLabelHtml(request, order, i18n))}
          >
            {t("returns.label.print")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border-2 border-dashed border-border-strong p-4 text-sm">
          <p className="text-xs font-medium tracking-wide text-fg-subtle uppercase">
            {request.dropOff === "branch" ? t("returns.label.branch") : t("returns.label.courier")}
          </p>
          <p className="mt-2 text-xs text-fg-subtle">{t("returns.label.rma")}</p>
          <p className="font-mono text-2xl font-bold tracking-wider text-fg">{request.number}</p>
          <div className="my-3 flex h-14 overflow-hidden rounded bg-surface" aria-hidden="true">
            {barcodeBars(request.number).map((width, index) => (
              <span
                key={index}
                className={index % 2 ? "bg-surface" : "bg-fg"}
                style={{ width: width * 2 }}
              />
            ))}
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-fg-subtle">{t("returns.label.to")}</dt>
              <dd className="text-fg">
                {RETURNS_CENTRE.name}
                <br />
                {formatAddress({
                  ...RETURNS_CENTRE,
                  country: countryName(RETURNS_CENTRE.country, locale),
                })}
              </dd>
            </div>
            {from && (
              <div>
                <dt className="text-xs text-fg-subtle">{t("returns.label.from")}</dt>
                <dd className="text-fg">
                  {from.name}
                  <br />
                  {formatAddress({ ...from, country: countryName(from.country, locale) })}
                </dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-xs text-fg-subtle">{t("returns.label.items")}</dt>
              <dd>
                <ul className="text-fg">
                  {returnItems(request, order).map((item) => (
                    <li key={item.key}>
                      {item.quantity} × {item.title}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
        <p className="text-sm text-fg-muted">
          {request.dropOff === "branch"
            ? t("returns.label.instructionsBranch")
            : t("returns.label.instructionsCourier")}
        </p>
        <Alert tone="info">{t("returns.label.demo")}</Alert>
      </div>
    </Dialog>
  );
}
