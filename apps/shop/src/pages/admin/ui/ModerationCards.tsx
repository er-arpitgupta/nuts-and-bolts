import { useState } from "react";
import { Link } from "react-router";
import { BadgeCheck, Ban, Check, MessageSquareReply, Store } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, Card, Field, Rating, RemoteImg, Textarea, toast } from "@nb/ui";
import { notify } from "@/entities/notification";
import { productPath, type RetailProduct } from "@/entities/product";
import { useReviewStore, type CustomerReview, type ProductQuestion } from "@/entities/review";

const REPLY_MAX = 600;

function ProductLine({
  product,
  productId,
}: {
  product: RetailProduct | undefined;
  productId: number;
}) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2 text-sm">
      {product && (
        <RemoteImg
          src={product.thumbnail}
          alt=""
          loading="lazy"
          className="size-9 shrink-0 rounded-lg border border-border bg-surface-2 object-contain"
        />
      )}
      <span className="min-w-0 truncate text-fg-muted">
        {product ? (
          <Link to={productPath(product)} className="font-medium text-primary hover:underline">
            {product.title}
          </Link>
        ) : (
          t("admin.reviews.unknownProduct", { id: productId })
        )}
      </span>
    </div>
  );
}

/** A customer review to publish (optionally with a store reply) or reject. */
export function ReviewModerationCard({
  review,
  product,
}: {
  review: CustomerReview;
  product: RetailProduct | undefined;
}) {
  const { t, formatDate } = useI18n();
  const [reply, setReply] = useState(review.reply?.text ?? "");
  const productName = product?.title ?? String(review.productId);

  const publish = () => {
    useReviewStore.getState().moderateReview(review.id, "published", reply.trim() || undefined);
    if (review.status !== "published")
      notify(
        [review.customerId],
        "review_published",
        { name: productName },
        product ? productPath(product) : null
      );
    toast.success(
      review.status === "published" ? t("admin.reviews.replySaved") : t("admin.reviews.published"),
      {
        description:
          review.customerId && review.status !== "published" ? t("admin.notified") : undefined,
      }
    );
  };
  const reject = () => {
    useReviewStore.getState().moderateReview(review.id, "rejected");
    toast.info(t("admin.reviews.rejectedToast"));
  };

  return (
    <li>
      <Card className="flex animate-fade-up flex-col gap-3 p-5">
        <ProductLine product={product} productId={review.productId} />
        <div className="flex flex-wrap items-center gap-2">
          <Rating value={review.rating} />
          <h2 className="text-base font-semibold text-fg">{review.title}</h2>
        </div>
        <p className="text-sm whitespace-pre-line text-fg">{review.body}</p>
        {review.photos.length > 0 && (
          <ul className="flex gap-2">
            {review.photos.map((photo, index) => (
              <li key={index}>
                <img
                  src={photo}
                  alt=""
                  className="size-16 rounded-lg border border-border object-cover"
                />
              </li>
            ))}
          </ul>
        )}
        <p className="flex flex-wrap items-center gap-2 text-xs text-fg-subtle">
          {t("admin.reviews.by", { name: review.name, date: formatDate(review.createdAt) })}
          {review.verifiedPurchase && (
            <Badge tone="success">
              <BadgeCheck aria-hidden="true" />
              {t("admin.reviews.verified")}
            </Badge>
          )}
        </p>
        {review.reply && (
          <div className="rounded-xl bg-surface-2 p-3 text-sm">
            <p className="flex items-center gap-1.5 text-xs font-medium text-fg">
              <Store className="size-3.5" aria-hidden="true" />
              {t("admin.reviews.existingReply")}
            </p>
            <p className="mt-1 text-fg-muted">{review.reply.text}</p>
          </div>
        )}
        {review.status !== "rejected" && (
          <Field label={t("admin.reviews.replyLabel")} hint={t("admin.reviews.replyHint")}>
            <Textarea
              rows={2}
              value={reply}
              maxLength={REPLY_MAX}
              onChange={(event) => setReply(event.target.value)}
            />
          </Field>
        )}
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          {review.status !== "published" ? (
            <Button icon={<Check aria-hidden="true" />} onClick={publish}>
              {t("admin.reviews.publish")}
            </Button>
          ) : (
            <Button
              variant="secondary"
              icon={<MessageSquareReply aria-hidden="true" />}
              onClick={publish}
              disabled={!reply.trim() || reply.trim() === review.reply?.text}
            >
              {t("admin.reviews.saveReply")}
            </Button>
          )}
          {review.status !== "rejected" && (
            <Button
              variant="ghost"
              icon={<Ban aria-hidden="true" />}
              onClick={reject}
              className="text-danger hover:text-danger"
            >
              {t("admin.reviews.reject")}
            </Button>
          )}
        </div>
      </Card>
    </li>
  );
}

/** A product question to answer as the store (which publishes it) or reject as spam. */
export function QuestionModerationCard({
  question,
  product,
}: {
  question: ProductQuestion;
  product: RetailProduct | undefined;
}) {
  const { t, formatDate } = useI18n();
  const [answer, setAnswer] = useState("");
  const productName = product?.title ?? String(question.productId);

  const publishAnswer = () => {
    const text = answer.trim();
    if (!text) return;
    useReviewStore
      .getState()
      .answerQuestion(question.id, { text, by: "store", name: t("brand.name") });
    notify(
      [question.customerId],
      "question_answered",
      { name: productName },
      product ? productPath(product) : null
    );
    setAnswer("");
    toast.success(t("admin.questions.answered"), {
      description: question.customerId ? t("admin.notified") : undefined,
    });
  };

  return (
    <li>
      <Card className="flex animate-fade-up flex-col gap-3 p-5">
        <ProductLine product={product} productId={question.productId} />
        <h2 className="text-base font-semibold text-fg">{question.text}</h2>
        <p className="text-xs text-fg-subtle">
          {t("admin.questions.asked", {
            name: question.name,
            date: formatDate(question.createdAt),
          })}
        </p>
        {question.answers.length > 0 && (
          <ul className="flex flex-col gap-2">
            {question.answers.map((item) => (
              <li key={item.id} className="rounded-xl bg-surface-2 p-3 text-sm">
                <p className="flex items-center gap-1.5 text-xs font-medium text-fg">
                  {item.by === "store" && <Store className="size-3.5" aria-hidden="true" />}
                  {t("admin.questions.answerMeta", {
                    name: item.name,
                    date: formatDate(item.createdAt),
                  })}
                </p>
                <p className="mt-1 text-fg-muted">{item.text}</p>
              </li>
            ))}
          </ul>
        )}
        {question.status !== "rejected" && (
          <Field label={t("admin.questions.answerLabel")}>
            <Textarea
              rows={2}
              value={answer}
              maxLength={REPLY_MAX}
              onChange={(event) => setAnswer(event.target.value)}
            />
          </Field>
        )}
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          {question.status !== "rejected" ? (
            <>
              <Button
                icon={<MessageSquareReply aria-hidden="true" />}
                onClick={publishAnswer}
                disabled={!answer.trim()}
              >
                {t("admin.questions.publishAnswer")}
              </Button>
              <Button
                variant="ghost"
                icon={<Ban aria-hidden="true" />}
                onClick={() => {
                  useReviewStore.getState().moderateQuestion(question.id, "rejected");
                  toast.info(t("admin.questions.rejectedToast"));
                }}
                className="text-danger hover:text-danger"
              >
                {t("admin.questions.reject")}
              </Button>
            </>
          ) : (
            <Button
              variant="secondary"
              onClick={() => {
                useReviewStore.getState().moderateQuestion(question.id, "pending");
                toast.info(t("admin.questions.restored"));
              }}
            >
              {t("admin.questions.restore")}
            </Button>
          )}
        </div>
      </Card>
    </li>
  );
}
