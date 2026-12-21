import { Mail } from "lucide-react";
import { SUPPORT_EMAIL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { firstName } from "@nb/commerce/account";
import { Alert, Button, Dialog } from "@nb/ui";
import type { Order } from "@/entities/order";
import { FulfilmentSummary } from "@/widgets/order-details/FulfilmentSummary";
import { OrderLinesList } from "@/widgets/order-details/OrderLinesList";
import { OrderTotalsList } from "@/widgets/order-details/OrderParts";

/** What the confirmation e-mail would look like (the demo store sends no e-mail). */
export function EmailPreviewDialog({
  order,
  open,
  onClose,
}: {
  order: Order;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const name =
    firstName(order.shippingAddress?.name ?? order.billingAddress?.name ?? "") || order.email;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t("checkout.email.title")}
      footer={<Button onClick={onClose}>{t("common.close")}</Button>}
    >
      <Alert tone="info" className="mb-4">
        {t("checkout.email.demo")}
      </Alert>
      <article className="overflow-hidden rounded-xl border border-border">
        <header className="flex flex-col gap-0.5 border-b border-border bg-surface-2 px-4 py-3 text-xs text-fg-muted">
          <p className="flex items-center gap-2 text-sm font-semibold text-fg">
            <Mail className="size-4 text-primary" aria-hidden="true" />
            {t("checkout.email.subject", { number: order.number })}
          </p>
          <p>{t("checkout.email.from", { email: SUPPORT_EMAIL })}</p>
          <p>{t("checkout.email.to", { email: order.email })}</p>
        </header>
        <div className="flex flex-col gap-4 p-4 text-sm text-fg">
          <p>{t("checkout.email.greeting", { name })}</p>
          <p className="text-fg-muted">{t("checkout.email.intro")}</p>
          <OrderLinesList lines={order.lines} compact />
          <OrderTotalsList order={order} />
          <FulfilmentSummary order={order} />
          <p className="text-fg-muted">{t("checkout.email.outro")}</p>
        </div>
      </article>
    </Dialog>
  );
}
