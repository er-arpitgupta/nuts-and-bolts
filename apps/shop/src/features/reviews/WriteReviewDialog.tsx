import { useId, useRef, useState, type FormEvent } from "react";
import { BadgeCheck, CheckCircle2, ImagePlus, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input, Textarea, toast } from "@nb/ui";
import { firstName } from "@nb/commerce/account";
import { useCurrentCustomer } from "@/entities/customer";
import { useCustomerOrders } from "@/entities/order";
import type { RetailProduct } from "@/entities/product";
import { purchasedProductIds } from "@/entities/recommendation";
import { useReviewStore, type FitFeedback } from "@/entities/review";
import { resizeImage } from "./lib/resize-image";
import { StarInput } from "./StarInput";

const MAX_REVIEW_PHOTOS = 3;
const TITLE_MAX = 80;
const BODY_MIN = 20;
const BODY_MAX = 2000;
const NAME_MAX = 40;
const FITS: FitFeedback[] = ["small", "true", "large"];

/** "Emma Wilson" → "Emma W." (how reviews are signed by default). */
const displayName = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${firstName(name)} ${parts.at(-1)![0]!.toUpperCase()}.` : name.trim();
};

interface Errors {
  rating?: boolean;
  title?: string;
  body?: string;
  name?: string;
  photos?: boolean;
}

/**
 * Review form: stars, title, text, fit (apparel and shoes), up to three photos (resized in the
 * browser) and the name shown. Reviews from customers who bought the product are marked
 * "Verified purchase". New reviews wait for moderation.
 */
export function WriteReviewDialog({
  product,
  open,
  onClose,
}: {
  product: RetailProduct;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const id = useId();
  const customer = useCurrentCustomer();
  const orders = useCustomerOrders(customer?.id);
  const verified = customer ? purchasedProductIds(orders).includes(product.id) : false;
  const fileInput = useRef<HTMLInputElement>(null);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [fit, setFit] = useState<FitFeedback | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [name, setName] = useState(() => (customer ? displayName(customer.name) : ""));
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const close = () => {
    onClose();
    if (done) {
      setRating(0);
      setTitle("");
      setBody("");
      setFit(null);
      setPhotos([]);
      setErrors({});
      setDone(false);
    }
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const room = MAX_REVIEW_PHOTOS - photos.length;
    const results = await Promise.allSettled(
      [...files].slice(0, room).map((file) => resizeImage(file))
    );
    const added = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : []
    );
    setPhotos((current) => [...current, ...added].slice(0, MAX_REVIEW_PHOTOS));
    setErrors((current) => ({ ...current, photos: added.length < results.length }));
    setBusy(false);
    if (fileInput.current) fileInput.current.value = "";
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!rating) next.rating = true;
    if (!title.trim()) next.title = t("validation.required");
    else if (title.trim().length > TITLE_MAX) next.title = t("validation.tooLong");
    if (body.trim().length < BODY_MIN)
      next.body = body.trim()
        ? t("reviews.write.bodyTooShort", { count: BODY_MIN })
        : t("validation.required");
    else if (body.trim().length > BODY_MAX) next.body = t("validation.tooLong");
    if (!name.trim()) next.name = t("validation.required");
    else if (name.trim().length > NAME_MAX) next.name = t("validation.tooLong");
    setErrors(next);
    if (next.rating || next.title || next.body || next.name) {
      const first = next.rating
        ? `${id}-rating`
        : next.title
          ? `${id}-title`
          : next.body
            ? `${id}-body`
            : `${id}-name`;
      const target = document.getElementById(first);
      const control = target?.matches("input, textarea")
        ? target
        : target?.querySelector<HTMLElement>("input, textarea");
      (control ?? target)?.focus();
      return;
    }
    useReviewStore.getState().addReview({
      productId: product.id,
      customerId: customer?.id ?? null,
      name: name.trim(),
      rating,
      title: title.trim(),
      body: body.trim(),
      fit: product.sizeGuide ? fit : null,
      photos,
      verifiedPurchase: verified,
    });
    toast.success(t("reviews.write.thanksTitle"), { description: t("reviews.write.thanksBody") });
    setDone(true);
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      size="lg"
      title={t("reviews.write.title")}
      description={product.title}
      footer={
        done ? (
          <Button onClick={close}>{t("common.done")}</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={close}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form={`${id}-form`} disabled={busy}>
              {t("reviews.write.submit")}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div
          className="flex animate-fade-up flex-col items-center gap-3 py-8 text-center"
          role="status"
        >
          <span className="grid size-14 place-items-center rounded-2xl bg-success-soft text-success">
            <CheckCircle2 className="size-7" aria-hidden="true" />
          </span>
          <p className="text-lg font-semibold text-fg">{t("reviews.write.thanksTitle")}</p>
          <p className="max-w-sm text-sm text-fg-muted">{t("reviews.write.thanksBody")}</p>
        </div>
      ) : (
        <form id={`${id}-form`} onSubmit={submit} noValidate className="flex flex-col gap-5">
          <p className="text-sm text-fg-muted">{t("reviews.write.guidelines")}</p>
          {verified && (
            <p className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-sm text-fg">
              <BadgeCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
              {t("reviews.write.verified")}
            </p>
          )}
          <div id={`${id}-rating`} tabIndex={-1} className="focus:outline-none">
            <StarInput
              label={t("reviews.write.rating")}
              value={rating}
              onChange={(value) => {
                setRating(value);
                setErrors((current) => ({ ...current, rating: false }));
              }}
              invalid={errors.rating}
              describedBy={errors.rating ? `${id}-rating-error` : undefined}
            />
            {errors.rating && (
              <p
                id={`${id}-rating-error`}
                role="alert"
                className="mt-1.5 text-xs font-medium text-danger"
              >
                {t("reviews.write.ratingRequired")}
              </p>
            )}
          </div>
          <Field
            id={`${id}-title`}
            label={t("reviews.write.headline")}
            required
            error={errors.title}
          >
            <Input
              value={title}
              maxLength={TITLE_MAX + 20}
              placeholder={t("reviews.write.headlinePlaceholder")}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
          <Field
            id={`${id}-body`}
            label={t("reviews.write.body")}
            required
            error={errors.body}
            hint={t("reviews.write.bodyHint", { count: BODY_MIN })}
          >
            <Textarea
              value={body}
              rows={5}
              maxLength={BODY_MAX + 100}
              placeholder={t("reviews.write.bodyPlaceholder")}
              onChange={(event) => setBody(event.target.value)}
            />
          </Field>
          {product.sizeGuide && (
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-fg">{t("reviews.write.fit")}</legend>
              <div className="flex flex-wrap gap-2">
                {FITS.map((option) => (
                  <label key={option} className="cursor-pointer">
                    <input
                      type="radio"
                      name={`${id}-fit`}
                      checked={fit === option}
                      onChange={() => setFit(option)}
                      className="peer sr-only"
                    />
                    <span className="inline-flex h-9 items-center rounded-full border border-border px-3.5 text-sm text-fg transition-colors peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:text-primary-soft-fg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring hover:border-border-strong">
                      {t(`reviews.fit.${option}`)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div>
            <p className="text-sm font-medium text-fg" id={`${id}-photos`}>
              {t("reviews.write.photos")}{" "}
              <span className="font-normal text-fg-subtle">({t("common.optional")})</span>
            </p>
            <p className="mt-0.5 text-xs text-fg-subtle">
              {t("reviews.write.photosHint", { count: MAX_REVIEW_PHOTOS })}
            </p>
            <ul className="mt-2 flex flex-wrap gap-2" aria-labelledby={`${id}-photos`}>
              {photos.map((photo, index) => (
                <li key={index} className="relative">
                  <img
                    src={photo}
                    alt={t("reviews.write.photoPreview", { index: index + 1 })}
                    className="size-20 rounded-lg border border-border object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                    aria-label={t("reviews.write.removePhoto", { index: index + 1 })}
                    className="absolute -end-1.5 -top-1.5 grid size-6 cursor-pointer place-items-center rounded-full bg-fg text-bg shadow-card"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
              {photos.length < MAX_REVIEW_PHOTOS && (
                <li>
                  <label className="grid size-20 cursor-pointer place-items-center rounded-lg border border-dashed border-border-strong text-fg-muted transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:bg-surface-2 hover:text-fg">
                    <input
                      ref={fileInput}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="sr-only"
                      onChange={(event) => void addPhotos(event.target.files)}
                    />
                    <span className="flex flex-col items-center gap-1 text-xs">
                      <ImagePlus className="size-5" aria-hidden="true" />
                      {t("reviews.write.addPhoto")}
                    </span>
                  </label>
                </li>
              )}
            </ul>
            {errors.photos && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
                {t("reviews.write.photoError")}
              </p>
            )}
          </div>
          <Field
            id={`${id}-name`}
            label={t("reviews.write.name")}
            hint={t("reviews.write.nameHint")}
            required
            error={errors.name}
          >
            <Input
              value={name}
              maxLength={NAME_MAX + 10}
              autoComplete="nickname"
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
        </form>
      )}
    </Dialog>
  );
}
