import { CalendarClock } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge } from "@nb/ui";
import type { Promotion } from "@/entities/promotion";
import type { RetailProduct } from "@/entities/product";
import { Countdown } from "@/features/flash-sale/Countdown";
import { useFlashSaleName } from "@/features/flash-sale/useFlashSaleName";
import { ProductRail } from "@/widgets/product-rail/ProductRail";

/** A live flash sale on the deals page: its name, countdown and products (anchor `#flash-<id>`). */
export function FlashSaleSection({
  sale,
  products,
}: {
  sale: Promotion;
  products: readonly RetailProduct[];
}) {
  const { t } = useI18n();
  const nameOf = useFlashSaleName();
  if (!products.length) return null;
  return (
    <div
      id={`flash-${sale.id}`}
      className="scroll-mt-28 rounded-3xl border border-danger/20 bg-danger-soft/50 p-4 sm:p-6 lg:scroll-mt-44"
    >
      <ProductRail
        title={nameOf(sale)}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone="danger" className="bg-danger text-white ring-0 dark:text-bg">
              {t("card.flash")}
            </Badge>
            {t("collections.flash.products", { count: products.length })}
          </span>
        }
        action={
          sale.endsAt ? (
            <Countdown
              until={Date.parse(sale.endsAt)}
              className="rounded-xl bg-surface px-3 py-2 text-sm text-danger shadow-card"
              clockClassName="text-base"
            />
          ) : undefined
        }
        products={products.slice(0, 8)}
      />
    </div>
  );
}

/** Teaser for the next flash sale, with a "Starts in" countdown. */
export function UpcomingFlashSale({ sale }: { sale: Promotion }) {
  const { t } = useI18n();
  const nameOf = useFlashSaleName();
  const name = nameOf(sale);
  return (
    <section
      aria-labelledby="upcoming-flash-title"
      className="flex flex-col gap-4 rounded-3xl border border-dashed border-border-strong bg-surface p-5 sm:flex-row sm:items-center sm:p-6"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-soft-fg">
        <CalendarClock className="size-6" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          {t("collections.flash.upcoming")}
        </p>
        <h2 id="upcoming-flash-title" className="mt-0.5 text-lg font-semibold text-fg">
          {name}
        </h2>
        <p className="mt-0.5 text-sm text-fg-muted">
          {t("collections.flash.upcomingBody", { name })}
        </p>
      </div>
      {sale.startsAt && (
        <Countdown
          kind="starts"
          until={Date.parse(sale.startsAt)}
          className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-fg"
          clockClassName="text-base"
        />
      )}
    </section>
  );
}
