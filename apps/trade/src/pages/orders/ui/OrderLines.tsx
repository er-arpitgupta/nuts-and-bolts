import { Link } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { slugify } from "@nb/platform/lib/slug";
import { Badge, CardHeader, DataTable, Money, type Column } from "@nb/ui";
import type { Order, OrderLine } from "@/entities/order";
import { ProductImage, productPath } from "@/entities/product";

/** The products of an order (a table on desktop, cards on phones). */
export function OrderLines({ order }: { order: Order }) {
  const { t, formatNumber } = useI18n();

  const columns: Array<Column<OrderLine>> = [
    {
      id: "product",
      header: t("orders.lines.product"),
      cell: (line) => (
        <div className="flex min-w-0 items-center gap-3">
          <ProductImage
            product={{ id: line.productId, title: line.title, thumbnail: line.thumbnail }}
            className="size-14 shrink-0 print:size-10"
          />
          <div className="min-w-0">
            <Link
              to={productPath({ id: line.productId, slug: slugify(line.title) })}
              className="line-clamp-2 font-medium text-fg hover:text-primary hover:underline"
            >
              {line.title}
            </Link>
            <p className="mt-0.5 font-mono text-xs text-fg-subtle">
              {t("orders.lines.sku", { sku: line.sku })}
            </p>
            {(line.quoteNumber || line.backordered > 0) && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {line.quoteNumber && (
                  <Badge tone="accent">
                    {t("orders.lines.quote", { quote: line.quoteNumber })}
                  </Badge>
                )}
                {line.backordered > 0 && (
                  <Badge tone="warning">
                    {t("orders.lines.backordered", { count: line.backordered })}
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "qty",
      header: t("orders.lines.qty"),
      align: "end",
      cell: (line) => <span className="tabular-nums">{formatNumber(line.quantity)}</span>,
    },
    {
      id: "unit",
      header: t("orders.lines.unitPrice"),
      align: "end",
      cell: (line) => <Money value={line.unitPrice} />,
    },
    {
      id: "total",
      header: t("orders.lines.lineTotal"),
      align: "end",
      cell: (line) => <Money value={line.lineTotal} className="font-semibold" />,
    },
  ];

  return (
    <section aria-labelledby="order-lines-title" className="flex flex-col gap-3">
      <CardHeader
        title={<span id="order-lines-title">{t("orders.lines.title")}</span>}
        description={t("common.items", { count: order.lines.length })}
        className="px-0 pt-0"
      />
      <DataTable
        columns={columns}
        rows={order.lines}
        getRowId={(line) => String(line.productId)}
        caption={t("orders.lines.caption", { number: order.number })}
      />
    </section>
  );
}
