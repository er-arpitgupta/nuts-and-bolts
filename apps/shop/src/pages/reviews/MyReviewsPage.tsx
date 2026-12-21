import { useMemo, useState } from "react";
import { Link } from "react-router";
import { MessageSquarePlus, MessageSquareReply, PenLine, Trash2 } from "lucide-react";
import { APP_NAME } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Rating,
  Skeleton,
  buttonVariants,
  toast,
  type Tone,
} from "@nb/ui";
import { useCurrentCustomer } from "@/entities/customer";
import { useCustomerOrders } from "@/entities/order";
import { ProductImage, productPath, useCatalog, type RetailProduct } from "@/entities/product";
import { purchasedProductIds } from "@/entities/recommendation";
import {
  removeReview,
  reviewsByCustomer,
  useReviewStore,
  type CustomerReview,
  type ModerationStatus,
} from "@/entities/review";

const STATUS_TONE: Record<ModerationStatus, Tone> = {
  pending: "warning",
  published: "success",
  rejected: "danger",
};

/** How many bought products are offered for review at once. */
const TO_REVIEW = 4;

function ReviewItem({
  review,
  product,
  onDelete,
}: {
  review: CustomerReview;
  product: RetailProduct | undefined;
  onDelete: () => void;
}) {
  const { t, formatDate } = useI18n();
  const name = product?.title ?? t("reviews.mine.productGone");
  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card sm:flex-row sm:p-5">
      <div className="w-20 shrink-0">
        {product ? (
          <Link to={productPath(product)} aria-hidden="true" tabIndex={-1}>
            <ProductImage product={product} />
          </Link>
        ) : (
          <Skeleton className="aspect-square rounded-xl" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {product ? (
            <Link to={productPath(product)} className="font-semibold text-fg hover:text-primary">
              {name}
            </Link>
          ) : (
            <span className="font-semibold text-fg-muted">{name}</span>
          )}
          <Badge tone={STATUS_TONE[review.status]} dot>
            {t(`reviews.mine.status.${review.status}`)}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Rating value={review.rating} />
          {review.title && <h3 className="font-medium text-fg">{review.title}</h3>}
        </div>
        <p className="text-sm whitespace-pre-line text-fg-muted">{review.body}</p>
        {review.photos.length > 0 && (
          <ul className="flex gap-2">
            {review.photos.map((photo, index) => (
              <li key={index}>
                <img
                  src={photo}
                  alt={t("reviews.photoAlt", { index: index + 1, name: review.name })}
                  className="size-16 rounded-lg border border-border object-cover"
                />
              </li>
            ))}
          </ul>
        )}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-subtle">
          <span>{t("reviews.mine.written", { date: formatDate(review.createdAt, "medium") })}</span>
          {review.status === "published" && (
            <>
              <span aria-hidden="true">·</span>
              <span>{t("reviews.mine.helpful", { count: review.helpful })}</span>
            </>
          )}
        </p>
        {review.status !== "published" && (
          <p className="text-sm text-fg-muted">{t(`reviews.mine.statusHint.${review.status}`)}</p>
        )}
        {review.reply && (
          <div className="flex gap-3 rounded-xl bg-surface-2/70 p-3.5 text-sm">
            <MessageSquareReply
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-medium text-fg">{t("reviews.reply", { store: APP_NAME })}</p>
              <p className="mt-0.5 text-fg-muted">{review.reply.text}</p>
            </div>
          </div>
        )}
        <div>
          <Button
            variant="ghost"
            size="sm"
            className="-ms-3 text-danger"
            onClick={onDelete}
            icon={<Trash2 aria-hidden="true" />}
            aria-label={t("reviews.mine.deleteNamed", { name })}
          >
            {t("reviews.mine.delete")}
          </Button>
        </div>
      </div>
    </li>
  );
}

/** `/account/reviews`: the customer's reviews with their moderation status, and products to review. */
export default function MyReviewsPage() {
  const { t } = useI18n();
  const customer = useCurrentCustomer();
  const reviews = useReviewStore((state) => state.reviews);
  const orders = useCustomerOrders(customer?.id);
  const { byId, isPending } = useCatalog();
  const [deleting, setDeleting] = useState<CustomerReview | null>(null);
  const mine = useMemo(
    () => (customer ? reviewsByCustomer(reviews, customer.id) : []),
    [reviews, customer]
  );
  const toReview = useMemo(() => {
    const reviewed = new Set(mine.map((review) => review.productId));
    const received = orders.filter(
      (order) => order.status === "delivered" || order.status === "collected"
    );
    return purchasedProductIds(received)
      .filter((id) => !reviewed.has(id))
      .map((id) => byId.get(id))
      .filter((product): product is RetailProduct => product !== undefined)
      .slice(0, TO_REVIEW);
  }, [mine, orders, byId]);

  usePageMeta({ title: t("reviews.mine.title"), noIndex: true });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t("reviews.mine.title")}
        description={t("reviews.mine.description")}
        className="mb-0"
      />

      {toReview.length > 0 && (
        <section
          aria-labelledby="to-review"
          className="rounded-2xl border border-border bg-primary-soft/40 p-5"
        >
          <h2 id="to-review" className="font-semibold text-fg">
            {t("reviews.mine.toReview")}
          </h2>
          <p className="mt-0.5 text-sm text-fg-muted">{t("reviews.mine.toReviewBody")}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {toReview.map((product) => (
              <li
                key={product.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3"
              >
                <span className="w-14 shrink-0">
                  <ProductImage product={product} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-medium text-fg">{product.title}</span>
                </span>
                <Link
                  to={`${productPath(product)}?review=write#reviews`}
                  className={buttonVariants({ size: "sm", variant: "secondary" })}
                  aria-label={t("reviews.mine.writeNamed", { name: product.title })}
                >
                  <PenLine aria-hidden="true" />
                  {t("reviews.write.cta")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isPending && mine.length > 0 ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : mine.length === 0 ? (
        <EmptyState
          icon={<MessageSquarePlus />}
          title={t("reviews.mine.emptyTitle")}
          description={t("reviews.mine.emptyBody")}
          action={
            <Link to="/account/orders" className={buttonVariants({ variant: "secondary" })}>
              {t("shell.orders")}
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {mine.map((review) => (
            <ReviewItem
              key={review.id}
              review={review}
              product={byId.get(review.productId)}
              onDelete={() => setDeleting(review)}
            />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) removeReview(deleting.id);
          setDeleting(null);
          toast.success(t("reviews.mine.deleted"));
        }}
        title={t("reviews.mine.confirmTitle")}
        description={t("reviews.mine.confirmBody")}
        confirmLabel={t("reviews.mine.delete")}
      />
    </div>
  );
}
