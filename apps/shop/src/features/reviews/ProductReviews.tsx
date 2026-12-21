import { useMemo, useState } from "react";
import { Camera, MessageSquarePlus, Star } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Button, EmptyState, Field, Rating, Select } from "@nb/ui";
import { useCurrentCustomer } from "@/entities/customer";
import type { RetailProduct } from "@/entities/product";
import {
  REVIEW_SORTS,
  combinedRating,
  filterReviews,
  publishedReviews,
  ratingHistogram,
  reviewEntries,
  sortReviews,
  useReviewStore,
  type ReviewFilter,
  type ReviewSort,
} from "@/entities/review";
import { ReviewCard } from "./ReviewCard";
import { WriteReviewDialog } from "./WriteReviewDialog";

const PAGE = 5;

/**
 * Ratings and reviews of a product: average and star histogram (bars filter the list), "with
 * photos" filter, sort, the reviews themselves and "Write a review". Combines the catalogue's
 * reviews with published customer reviews.
 */
export function ProductReviews({
  product,
  writing,
  onWritingChange,
}: {
  product: RetailProduct;
  writing: boolean;
  onWritingChange: (writing: boolean) => void;
}) {
  const { t, formatNumber, formatPercent, formatDate } = useI18n();
  const customer = useCurrentCustomer();
  const all = useReviewStore((state) => state.reviews);
  const published = useMemo(() => publishedReviews(all, product.id), [all, product.id]);
  const entries = useMemo(() => reviewEntries(product, published), [product, published]);
  const summary = combinedRating(product, published);
  const histogram = useMemo(() => ratingHistogram(product, published), [product, published]);
  const [filter, setFilter] = useState<ReviewFilter>({ stars: null, withPhotos: false });
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [visible, setVisible] = useState(PAGE);
  const shown = useMemo(
    () => sortReviews(filterReviews(entries, filter), sort),
    [entries, filter, sort]
  );
  const mine = customer
    ? all.find(
        (review) =>
          review.productId === product.id &&
          review.customerId === customer.id &&
          review.status === "pending"
      )
    : undefined;
  const total = histogram.reduce((sum, count) => sum + count, 0);
  const hasPhotos = entries.some((entry) => entry.photos.length > 0);
  const filtered = filter.stars !== null || filter.withPhotos;

  const changeFilter = (next: ReviewFilter) => {
    setFilter(next);
    setVisible(PAGE);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-12">
      <div className="flex flex-col gap-5">
        <div>
          <p className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-tight text-fg tabular-nums">
              {formatNumber(summary.rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </span>
            <span className="text-sm text-fg-muted">{t("reviews.outOf")}</span>
          </p>
          <Rating value={summary.rating} size="md" className="mt-1" />
          <p className="mt-1 text-sm text-fg-muted">
            {t("reviews.basedOn", { count: summary.count })}
          </p>
        </div>

        {total > 0 && (
          <ul className="flex flex-col gap-1.5" aria-label={t("reviews.histogram")}>
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = histogram[stars - 1] ?? 0;
              const share = total ? count / total : 0;
              const active = filter.stars === stars;
              return (
                <li key={stars}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => changeFilter({ ...filter, stars: active ? null : stars })}
                    className={cn(
                      "group flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-1 text-sm transition-colors hover:bg-surface-2",
                      active && "bg-primary-soft text-primary-soft-fg hover:bg-primary-soft"
                    )}
                  >
                    <span
                      className="flex w-9 shrink-0 items-center gap-1 tabular-nums"
                      aria-hidden="true"
                    >
                      {formatNumber(stars)}
                      <Star className="size-3.5 fill-amber-400 text-amber-400" />
                    </span>
                    <span
                      className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3"
                      aria-hidden="true"
                    >
                      <span
                        className="block h-full rounded-full bg-amber-400 transition-[width] duration-500"
                        style={{ width: `${share * 100}%` }}
                      />
                    </span>
                    <span
                      className="w-10 shrink-0 text-end text-xs text-fg-muted tabular-nums"
                      aria-hidden="true"
                    >
                      {formatPercent(share)}
                    </span>
                    <span className="sr-only">
                      {t("reviews.histogramRow", {
                        stars: t("reviews.stars", { count: stars }),
                        percent: formatPercent(share),
                      })}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex flex-col gap-2 rounded-2xl border border-border p-4">
          <p className="text-sm font-semibold text-fg">{t("reviews.write.promptTitle")}</p>
          <p className="text-sm text-fg-muted">{t("reviews.write.promptBody")}</p>
          <Button
            variant="secondary"
            className="mt-1"
            onClick={() => onWritingChange(true)}
            icon={<MessageSquarePlus aria-hidden="true" />}
          >
            {t("reviews.write.cta")}
          </Button>
        </div>
      </div>

      <div className="min-w-0">
        {mine && (
          <Alert tone="info" className="mb-5">
            {t("reviews.pendingNotice", { date: formatDate(mine.createdAt, "medium") })}
          </Alert>
        )}

        {entries.length === 0 ? (
          <EmptyState
            compact
            icon={<MessageSquarePlus />}
            title={t("reviews.empty.title")}
            description={t("reviews.empty.body")}
            action={<Button onClick={() => onWritingChange(true)}>{t("reviews.write.cta")}</Button>}
          />
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-fg-muted" aria-live="polite" aria-atomic="true">
                  {t("reviews.showing", { count: shown.length })}
                </p>
                {hasPhotos && (
                  <button
                    type="button"
                    aria-pressed={filter.withPhotos}
                    onClick={() => changeFilter({ ...filter, withPhotos: !filter.withPhotos })}
                    className={cn(
                      "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors [&_svg]:size-3.5",
                      filter.withPhotos
                        ? "border-primary bg-primary-soft text-primary-soft-fg"
                        : "border-border text-fg-muted hover:text-fg"
                    )}
                  >
                    <Camera aria-hidden="true" />
                    {t("reviews.filter.withPhotos")}
                  </button>
                )}
                {filtered && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => changeFilter({ stars: null, withPhotos: false })}
                  >
                    {t("reviews.clearFilters")}
                  </Button>
                )}
              </div>
              <Field
                label={t("reviews.sort.label")}
                className="flex-row items-center gap-2 [&_label]:whitespace-nowrap [&_label]:text-fg-muted"
              >
                <Select<ReviewSort>
                  selectSize="sm"
                  value={sort}
                  onValueChange={setSort}
                  className="min-w-40"
                  options={REVIEW_SORTS.map((key) => ({
                    value: key,
                    label: t(`reviews.sort.${key}`),
                  }))}
                />
              </Field>
            </div>

            {shown.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border-strong p-6 text-center text-sm text-fg-muted">
                {t("reviews.noMatch")}
              </p>
            ) : (
              <div>
                {shown.slice(0, visible).map((entry) => (
                  <ReviewCard key={entry.id} review={entry} />
                ))}
              </div>
            )}
            {shown.length > visible && (
              <Button
                variant="secondary"
                className="mt-4"
                onClick={() => setVisible((value) => value + PAGE)}
              >
                {t("reviews.showMore", { count: shown.length - visible })}
              </Button>
            )}
          </>
        )}
      </div>

      <WriteReviewDialog product={product} open={writing} onClose={() => onWritingChange(false)} />
    </div>
  );
}
