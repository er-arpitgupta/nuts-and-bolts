import { Link } from "react-router";
import { ArrowRight, Zap } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { track } from "@/entities/analytics";
import type { Promotion } from "@/entities/promotion";
import { Countdown } from "@/features/flash-sale/Countdown";
import { useFlashSaleName } from "@/features/flash-sale/useFlashSaleName";

/**
 * Live flash sales as a strip of cards with countdowns (home page). Each card links to its section
 * on the deals page.
 */
export function FlashSaleStrip({
  sales,
  className,
}: {
  sales: readonly Promotion[];
  className?: string;
}) {
  const { t } = useI18n();
  const nameOf = useFlashSaleName();
  if (!sales.length) return null;
  return (
    <section
      aria-labelledby="flash-strip-title"
      className={cn(
        "relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-primary to-primary-hover p-5 text-primary-fg shadow-raised sm:p-6",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="absolute -end-16 -top-24 -z-10 size-72 rounded-full bg-primary-fg/10 blur-2xl"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="grid size-10 place-items-center rounded-xl bg-primary-fg/15"
            aria-hidden="true"
          >
            <Zap className="size-5 fill-current" />
          </span>
          <div>
            <h2 id="flash-strip-title" className="text-lg font-semibold sm:text-xl">
              {t("collections.flash.title")}
            </h2>
            <p className="text-sm">{t("collections.flash.description")}</p>
          </div>
        </div>
        <Link
          to="/deals"
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary-fg px-3.5 py-2 text-sm font-semibold text-primary shadow-xs transition-transform hover:scale-[1.02]"
        >
          {t("collections.flash.viewAll")}
          <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
        </Link>
      </div>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sales.map((sale) => {
          const name = nameOf(sale);
          return (
            <li key={sale.id}>
              <Link
                to={`/deals#flash-${sale.id}`}
                onClick={() =>
                  track("select_promotion", { promotion: sale.id, source: "home_strip" })
                }
                className="flex h-full flex-col gap-2 rounded-2xl bg-primary-fg/10 p-4 ring-1 ring-primary-fg/25 transition-colors hover:bg-primary-fg/20 focus-visible:outline-primary-fg"
              >
                <span className="font-semibold">{name}</span>
                {sale.endsAt && (
                  <Countdown
                    until={Date.parse(sale.endsAt)}
                    className="text-sm"
                    clockClassName="rounded-md bg-primary-fg/15 px-1.5 py-0.5"
                  />
                )}
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium underline-offset-4">
                  {t("collections.flash.shop")}
                  <ArrowRight className="size-3.5 flip-rtl" aria-hidden="true" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
