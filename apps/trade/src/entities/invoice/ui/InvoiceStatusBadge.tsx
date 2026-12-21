import { useI18n } from "@nb/platform/i18n";
import { Badge, type Tone } from "@nb/ui";
import { invoiceStatus, type Invoice, type InvoiceStatus } from "../model/invoice";

const TONE: Record<InvoiceStatus, Tone> = {
  open: "info",
  overdue: "danger",
  paid: "success",
  void: "neutral",
};

export function InvoiceStatusBadge({
  invoice,
  status,
}: {
  invoice?: Invoice;
  status?: InvoiceStatus;
}) {
  const { t } = useI18n();
  const value = status ?? (invoice ? invoiceStatus(invoice) : "open");
  return (
    <Badge tone={TONE[value]} dot>
      {t(`invoices.status.${value}`)}
    </Badge>
  );
}
