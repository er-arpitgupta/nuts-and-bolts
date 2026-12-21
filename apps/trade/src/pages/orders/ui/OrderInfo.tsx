import type { ReactNode } from "react";
import { CreditCard, MapPin, Store, StickyNote } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Card, CardBody, CardHeader, DescriptionList } from "@nb/ui";
import type { PaymentTermsCode } from "@/entities/invoice";
import { findBranch, formatBranchAddress } from "@nb/commerce/location";
import type { Order } from "@/entities/order";
import { AddressBlock } from "@/entities/user";

function InfoCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="print:break-inside-avoid print:shadow-none">
      <CardHeader
        title={
          <span className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:text-fg-subtle">
            {icon}
            {title}
          </span>
        }
      />
      <CardBody className="pt-3">{children}</CardBody>
    </Card>
  );
}

function NotProvided() {
  const { t } = useI18n();
  return <span className="font-normal text-fg-subtle">{t("orders.info.none")}</span>;
}

/** Where the order goes: address or pickup branch, method and delivery dates. */
export function OrderDeliveryCard({ order }: { order: Order }) {
  const { t, formatDate } = useI18n();
  const branch = order.shippingMethod === "pickup" ? findBranch(order.pickupBranchId) : null;
  return (
    <InfoCard
      title={t("orders.info.delivery")}
      icon={order.shippingMethod === "pickup" ? <Store /> : <MapPin />}
    >
      <div className="flex flex-col gap-4">
        {branch ? (
          <div className="text-sm">
            <p className="text-fg-subtle">{t("orders.info.pickupAt")}</p>
            <p className="mt-0.5 font-medium text-fg">{branch.name}</p>
            <p className="text-fg-muted">{formatBranchAddress(branch)}</p>
            <a
              href={`tel:${branch.phone.replace(/[^\d+]/g, "")}`}
              className="text-primary tabular-nums hover:underline"
            >
              {branch.phone}
            </a>
          </div>
        ) : order.shippingAddress ? (
          <div className="text-sm">
            <p className="mb-0.5 text-fg-subtle">{t("orders.info.shipTo")}</p>
            <AddressBlock address={order.shippingAddress} />
          </div>
        ) : null}
        <DescriptionList
          items={[
            {
              term: t("orders.info.method"),
              details: t(`orders.shippingMethod.${order.shippingMethod}`),
            },
            {
              term: t("orders.info.requested"),
              details: order.requestedDeliveryDate ? (
                formatDate(order.requestedDeliveryDate)
              ) : (
                <NotProvided />
              ),
            },
            {
              term: t("orders.info.estimated"),
              details: order.estimatedDelivery ? (
                formatDate(order.estimatedDelivery)
              ) : (
                <NotProvided />
              ),
            },
          ]}
        />
      </div>
    </InfoCard>
  );
}

/** How the order is paid: method, terms, PO number, buyer and billing address. */
export function OrderPaymentCard({
  order,
  terms,
}: {
  order: Order;
  terms: PaymentTermsCode | null;
}) {
  const { t } = useI18n();
  return (
    <InfoCard title={t("orders.info.payment")} icon={<CreditCard />}>
      <div className="flex flex-col gap-4">
        <DescriptionList
          items={[
            {
              term: t("orders.info.paymentMethod"),
              details: t(`orders.paymentMethod.${order.paymentMethod}`),
            },
            {
              term: t("orders.info.terms"),
              details: terms ? t(`invoices.terms.${terms}`) : <NotProvided />,
            },
            {
              term: t("orders.info.po"),
              details: order.poNumber ? (
                <span className="font-mono">{order.poNumber}</span>
              ) : (
                <NotProvided />
              ),
            },
            { term: t("orders.info.buyer"), details: order.buyerName },
          ]}
        />
        {order.billingAddress && (
          <div className="text-sm">
            <p className="mb-0.5 text-fg-subtle">{t("orders.info.billTo")}</p>
            <AddressBlock address={order.billingAddress} />
          </div>
        )}
      </div>
    </InfoCard>
  );
}

/** The buyer's notes for the order (nothing when there are none). */
export function OrderNotesCard({ order }: { order: Order }) {
  const { t } = useI18n();
  if (!order.notes) return null;
  return (
    <InfoCard title={t("orders.info.notes")} icon={<StickyNote />}>
      <p className="text-sm whitespace-pre-line text-fg">{order.notes}</p>
    </InfoCard>
  );
}
