import type { ReactNode, Ref } from "react";
import { Link } from "react-router";
import { Gift, Lock, ShieldCheck, Star } from "lucide-react";
import { Trans, useI18n, type MessageKey } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { PasswordInput, PasswordStrength } from "@nb/commerce/account/ui";
import { Alert, Badge, Button, Checkbox, Field } from "@nb/ui";
import type { CartItem } from "@/entities/cart";
import { ADULT_AGE } from "@/entities/customer";
import { WELCOME_BONUS } from "@/entities/loyalty";
import type { RetailProduct } from "@/entities/product";
import { ProductImage, useColorLabel, variantLabel } from "@/entities/product";
import { fieldId, type CheckoutDraft, type CheckoutStep, type DraftErrors } from "../model/draft";
import { StepSection } from "./CheckoutParts";

function ReviewBlock({
  title,
  step,
  onEdit,
  children,
}: {
  title: string;
  step: CheckoutStep;
  onEdit: (step: CheckoutStep) => void;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className="flex items-start justify-between gap-4 py-4 first:pt-0">
      <div className="min-w-0 text-sm">
        <h3 className="text-xs font-medium tracking-wide text-fg-subtle uppercase">{title}</h3>
        <div className="mt-1 text-fg">{children}</div>
      </div>
      <Button
        variant="link"
        size="sm"
        onClick={() => onEdit(step)}
        aria-label={t("checkout.editSection", { section: title })}
      >
        {t("checkout.edit")}
      </Button>
    </div>
  );
}

const legalLink = (to: string) => (children: ReactNode) => (
  <Link to={to} target="_blank" className="font-medium text-primary underline underline-offset-2">
    {children}
  </Link>
);

export function ReviewStep({
  draft,
  update,
  errors,
  guest,
  contact,
  delivery,
  payment,
  items,
  gifts,
  giftMessage,
  ageVerified,
  accountRequired,
  emailTaken,
  password,
  onPasswordChange,
  pointsToEarn,
  total,
  placing,
  placeError,
  onEdit,
  onPlace,
  headingRef,
}: {
  draft: CheckoutDraft;
  update: (patch: Partial<CheckoutDraft>) => void;
  errors: DraftErrors;
  guest: boolean;
  contact: ReactNode;
  delivery: ReactNode;
  payment: ReactNode;
  items: readonly CartItem[];
  gifts: readonly RetailProduct[];
  giftMessage: string;
  ageVerified: boolean;
  accountRequired: boolean;
  emailTaken: boolean;
  password: string;
  onPasswordChange: (password: string) => void;
  pointsToEarn: number;
  total: string;
  placing: boolean;
  placeError: MessageKey | null;
  onEdit: (step: CheckoutStep) => void;
  onPlace: () => void;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const { t } = useI18n();
  const colorLabel = useColorLabel();
  const error = (key: string) => (errors[key] ? t(errors[key]!) : undefined);
  const creating = guest && (draft.createAccount || accountRequired) && !emailTaken;

  return (
    <StepSection
      title={t("checkout.review.title")}
      description={t("checkout.review.description")}
      headingRef={headingRef}
    >
      <div className="divide-y divide-border">
        <ReviewBlock title={t("checkout.review.contact")} step="contact" onEdit={onEdit}>
          {contact}
        </ReviewBlock>
        <ReviewBlock title={t("checkout.review.delivery")} step="delivery" onEdit={onEdit}>
          {delivery}
        </ReviewBlock>
        <ReviewBlock title={t("checkout.review.payment")} step="payment" onEdit={onEdit}>
          {payment}
        </ReviewBlock>
      </div>

      <h3 className="mt-2 text-xs font-medium tracking-wide text-fg-subtle uppercase">
        {t("checkout.review.items")}
      </h3>
      <ul className="mt-2 flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.line.key} className="flex items-center gap-3 text-sm">
            <ProductImage product={item.product} className="w-12 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-1 font-medium text-fg">{item.product.title}</span>
              <span className="block text-xs text-fg-muted">
                {[
                  item.variant ? variantLabel(item.variant, colorLabel) : null,
                  t("orders.line.qty", { count: item.line.quantity }),
                  item.line.subscription ? t(`cart.subscription.${item.line.subscription}`) : null,
                  item.line.giftWrap ? t("orders.line.giftWrap") : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
          </li>
        ))}
        {gifts.map((gift) => (
          <li key={gift.id} className="flex items-center gap-3 text-sm">
            <ProductImage product={gift} className="w-12 shrink-0" />
            <span className="min-w-0 flex-1 font-medium text-fg">{gift.title}</span>
            <Badge tone="accent">
              <Gift aria-hidden="true" />
              {t("cart.line.gift")}
            </Badge>
          </li>
        ))}
      </ul>
      {giftMessage && (
        <p className="mt-4 rounded-xl bg-surface-2 p-3 text-sm text-fg-muted">
          <span className="block text-xs font-medium text-fg-subtle">
            {t("orders.detail.giftMessage")}
          </span>
          “{giftMessage}”
        </p>
      )}
      {ageVerified && (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-success">
          <ShieldCheck className="size-4" aria-hidden="true" />
          {t("checkout.age.verified", { age: ADULT_AGE })}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-4 border-t border-border pt-5">
        {guest && (
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-2/40 p-4">
            {emailTaken ? (
              <p className="text-sm text-fg-muted">
                <Trans
                  k="checkout.review.accountExists"
                  tags={{
                    login: (children) => (
                      <Link
                        to="/login?redirect=%2Fcheckout"
                        className="font-semibold text-primary hover:underline"
                      >
                        {children}
                      </Link>
                    ),
                  }}
                />
              </p>
            ) : accountRequired ? (
              <p className="text-sm text-fg-muted">{t("checkout.review.accountRequired")}</p>
            ) : (
              <Checkbox
                checked={draft.createAccount}
                onChange={(event) => update({ createAccount: event.target.checked })}
                label={t("checkout.review.account", { points: WELCOME_BONUS })}
                description={t("checkout.review.accountHint")}
              />
            )}
            {creating && (
              <Field
                id={fieldId("password")}
                label={t("checkout.review.password")}
                error={error("password")}
                required
                className="animate-fade-in"
              >
                <PasswordInput
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => onPasswordChange(event.target.value)}
                  maxLength={128}
                />
              </Field>
            )}
            {creating && <PasswordStrength password={password} />}
          </div>
        )}

        <div
          id={fieldId("acceptTerms")}
          tabIndex={-1}
          data-invalid={errors.acceptTerms ? "true" : undefined}
          className="rounded-lg focus:outline-none"
        >
          <Checkbox
            checked={draft.acceptTerms}
            onChange={(event) => update({ acceptTerms: event.target.checked })}
            aria-invalid={errors.acceptTerms ? true : undefined}
            aria-describedby={errors.acceptTerms ? "checkout-terms-error" : undefined}
            label={
              <Trans
                k="checkout.review.terms"
                tags={{
                  terms: legalLink("/policies/terms"),
                  privacy: legalLink("/policies/privacy"),
                }}
              />
            }
          />
          {errors.acceptTerms && (
            <p
              id="checkout-terms-error"
              role="alert"
              className="ms-6.5 mt-1.5 text-sm font-medium text-danger"
            >
              {t(errors.acceptTerms)}
            </p>
          )}
        </div>

        {pointsToEarn > 0 && !guest && (
          <p className="flex items-center gap-2 text-sm text-fg-muted">
            <Star className="size-4 text-accent" aria-hidden="true" />
            {t("checkout.review.earn", { points: pointsToEarn })}
          </p>
        )}

        {placeError && (
          <Alert tone="danger" title={t("checkout.error.title")}>
            {t(placeError)}
          </Alert>
        )}

        <Button
          size="lg"
          onClick={onPlace}
          loading={placing}
          icon={<Lock aria-hidden="true" />}
          className={cn("w-full")}
        >
          {placing ? t("checkout.review.placing") : t("checkout.review.place", { total })}
        </Button>
      </div>
    </StepSection>
  );
}
