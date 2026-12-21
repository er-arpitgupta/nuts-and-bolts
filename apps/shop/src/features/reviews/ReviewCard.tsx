import { useState } from "react";
import { BadgeCheck, MessageSquareReply, ThumbsDown, ThumbsUp } from "lucide-react";
import { APP_NAME } from "@nb/platform/config/env";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Dialog, Rating } from "@nb/ui";
import { useReviewStore, type ReviewEntry } from "@/entities/review";

const voteButton =
  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors [&_svg]:size-3.5";

/** One review: stars, title, text, reviewer, verified badge, fit, photos, store reply and votes. */
export function ReviewCard({ review }: { review: ReviewEntry }) {
  const { t, formatDate } = useI18n();
  const vote = useReviewStore((state) => state.votes[review.id]);
  const [photo, setPhoto] = useState<number | null>(null);
  const name = review.name || t("reviews.anonymous");

  return (
    <article className="flex flex-col gap-2.5 border-b border-border py-5 first:pt-0 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Rating value={review.rating} />
        {review.title && <h3 className="font-semibold text-fg">{review.title}</h3>}
      </div>
      <p className="text-sm leading-relaxed whitespace-pre-line text-fg-muted">{review.body}</p>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-subtle">
        <span className="font-medium text-fg">{name}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={review.date}>{formatDate(review.date, "medium")}</time>
        {review.verifiedPurchase && (
          <Badge tone="success">
            <BadgeCheck aria-hidden="true" />
            {t("reviews.verified")}
          </Badge>
        )}
        {review.fit && (
          <Badge tone="neutral">
            {t("reviews.fit.label", { fit: t(`reviews.fit.${review.fit}`) })}
          </Badge>
        )}
      </p>

      {review.photos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {review.photos.map((src, index) => (
            <li key={index}>
              <button
                type="button"
                onClick={() => setPhoto(index)}
                className="block cursor-zoom-in overflow-hidden rounded-lg border border-border"
                aria-label={t("reviews.photoOpen", { index: index + 1, name })}
              >
                <img src={src} alt="" className="size-20 object-cover" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {review.reply && (
        <div className="mt-1 flex gap-3 rounded-xl bg-surface-2/70 p-3.5 text-sm">
          <MessageSquareReply className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-medium text-fg">{t("reviews.reply", { store: APP_NAME })}</p>
            <p className="mt-0.5 text-fg-muted">{review.reply.text}</p>
          </div>
        </div>
      )}

      {review.source === "customer" && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-fg-subtle">{t("reviews.helpful.question")}</span>
          <button
            type="button"
            aria-pressed={vote === "up"}
            onClick={() => useReviewStore.getState().vote(review.id, "up")}
            className={cn(
              voteButton,
              vote === "up"
                ? "border-primary bg-primary-soft text-primary-soft-fg"
                : "border-border text-fg-muted hover:text-fg"
            )}
          >
            <ThumbsUp aria-hidden="true" />
            {t("reviews.helpful.up", { count: review.helpful })}
          </button>
          <button
            type="button"
            aria-pressed={vote === "down"}
            onClick={() => useReviewStore.getState().vote(review.id, "down")}
            className={cn(
              voteButton,
              vote === "down"
                ? "border-primary bg-primary-soft text-primary-soft-fg"
                : "border-border text-fg-muted hover:text-fg"
            )}
          >
            <ThumbsDown aria-hidden="true" />
            {t("reviews.helpful.down", { count: review.notHelpful })}
          </button>
        </div>
      )}

      {review.photos.length > 0 && (
        <Dialog
          open={photo !== null}
          onClose={() => setPhoto(null)}
          title={t("reviews.photoTitle", { name })}
          size="lg"
        >
          {photo !== null && review.photos[photo] && (
            <img
              src={review.photos[photo]}
              alt={t("reviews.photoAlt", { index: photo + 1, name })}
              className="mx-auto max-h-[70dvh] rounded-xl object-contain"
            />
          )}
        </Dialog>
      )}
    </article>
  );
}
