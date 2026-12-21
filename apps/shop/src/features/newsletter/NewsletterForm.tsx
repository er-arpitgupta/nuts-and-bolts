import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Check, Copy, MailCheck, Send, ShoppingBag } from "lucide-react";
import { Trans, useI18n } from "@nb/platform/i18n";
import { openCart } from "@nb/platform/model/ui-store";
import { Button, Checkbox, Input, toast } from "@nb/ui";
import { isValidEmail, normalizeEmail } from "@nb/commerce/account";
import { track } from "@/entities/analytics";
import { cartActions } from "@/entities/cart";
import { getCurrentCustomer, useCustomersStore } from "@/entities/customer";
import { NEWSLETTER_CODE, useCurrentSubscription, useNewsletterStore } from "@/entities/newsletter";
import { isLive, usePromotions } from "@/entities/promotion";

/** Keeps the signed-in customer's marketing preference in step with the subscription. */
function syncCustomerMarketing(email: string, subscribed: boolean) {
  const customer = getCurrentCustomer();
  if (!customer || customer.email !== normalizeEmail(email)) return;
  useCustomersStore.getState().update(customer.id, (current) => ({
    ...current,
    marketing: { ...current.marketing, email: subscribed },
  }));
}

const linkButton =
  "cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline";

/** The welcome code with copy and "add to cart" actions (only while the promotion is live). */
function WelcomeCode() {
  const { t } = useI18n();
  const promotions = usePromotions();
  const [now] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const live = promotions.some(
    (promotion) => promotion.code === NEWSLETTER_CODE && isLive(promotion, now)
  );
  if (!live) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(NEWSLETTER_CODE);
      setCopied(true);
      toast.success(t("newsletter.codeCopied"));
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="sr-only">{t("newsletter.code")}</p>
      <div className="flex items-center gap-2">
        <span className="flex h-10 flex-1 items-center justify-center rounded-lg border border-dashed border-primary/50 bg-primary-soft font-mono text-base font-semibold tracking-widest text-primary-soft-fg">
          {NEWSLETTER_CODE}
        </span>
        <Button
          variant="secondary"
          size="icon"
          aria-label={t("newsletter.copyCode")}
          title={t("newsletter.copyCode")}
          onClick={() => void copy()}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </Button>
      </div>
      <Button
        variant="soft"
        size="sm"
        icon={<ShoppingBag aria-hidden="true" />}
        onClick={() => {
          cartActions.applyCode(NEWSLETTER_CODE);
          toast.success(t("newsletter.codeApplied", { code: NEWSLETTER_CODE }), {
            action: { label: t("card.viewCart"), onClick: openCart },
          });
        }}
      >
        {t("newsletter.applyCode")}
      </Button>
    </div>
  );
}

/**
 * Footer newsletter sign-up with explicit consent and a (simulated) double opt-in: the address is
 * "pending" until the link in the confirmation e-mail is opened, then the welcome code is shown.
 * The state is kept on this device, so returning subscribers see it again.
 */
export default function NewsletterForm() {
  const { t } = useI18n();
  const id = useId();
  const subscription = useCurrentSubscription();
  const [email, setEmail] = useState(() => getCurrentCustomer()?.email ?? "");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; consent?: string }>({});
  const [already, setAlready] = useState(false);
  const headingRef = useRef<HTMLParagraphElement>(null);
  /** Move focus to the new step after the visitor's action replaced the one they were in. */
  const focusNext = useRef(false);
  const status = subscription?.status ?? null;

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    if (status === null) document.getElementById(`${id}-email`)?.focus();
    else headingRef.current?.focus();
  }, [status, already, id]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next = {
      email: isValidEmail(email) ? undefined : t("validation.email"),
      consent: consent ? undefined : t("newsletter.consentRequired"),
    };
    setErrors(next);
    if (next.email || next.consent) {
      document.getElementById(next.email ? `${id}-email` : `${id}-consent`)?.focus();
      return;
    }
    const result = useNewsletterStore.getState().subscribe(email, "footer");
    focusNext.current = true;
    setAlready(result === "already_confirmed");
    setConsent(false);
  };

  const confirm = () => {
    if (!subscription) return;
    focusNext.current = true;
    useNewsletterStore.getState().confirm(subscription.email);
    syncCustomerMarketing(subscription.email, true);
    track("generate_lead", { source: "footer", method: "newsletter" });
    toast.success(t("newsletter.success"));
    setAlready(false);
  };

  return (
    <div className="flex flex-col gap-2">
      {status === null && (
        <form
          noValidate
          onSubmit={onSubmit}
          className="flex flex-col gap-2.5"
          aria-labelledby={`${id}-title`}
        >
          <div>
            <p id={`${id}-title`} className="text-sm font-semibold text-fg">
              {t("newsletter.title")}
            </p>
            <p className="mt-0.5 text-xs text-fg-muted">{t("newsletter.description")}</p>
          </div>
          <div className="flex gap-2">
            <Input
              id={`${id}-email`}
              type="email"
              inputMode="email"
              autoComplete="email"
              aria-label={t("newsletter.email")}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? `${id}-email-error` : undefined}
              placeholder={t("newsletter.email")}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="flex-1"
            />
            <Button type="submit" icon={<Send className="flip-rtl" aria-hidden="true" />}>
              {t("newsletter.subscribe")}
            </Button>
          </div>
          {errors.email && (
            <p id={`${id}-email-error`} className="text-xs text-danger">
              {errors.email}
            </p>
          )}
          <Checkbox
            id={`${id}-consent`}
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? `${id}-consent-error` : undefined}
            label={
              <span className="text-xs text-fg-muted">
                <Trans
                  k="newsletter.consent"
                  tags={{
                    privacy: (children) => (
                      <Link
                        to="/policies/privacy"
                        className="text-primary underline underline-offset-2"
                      >
                        {children}
                      </Link>
                    ),
                  }}
                />
              </span>
            }
          />
          {errors.consent && (
            <p id={`${id}-consent-error`} className="text-xs text-danger">
              {errors.consent}
            </p>
          )}
        </form>
      )}

      {status === "pending" && subscription && (
        <div className="flex animate-fade-in flex-col gap-2.5 rounded-xl border border-border bg-surface-2/60 p-4">
          <p
            ref={headingRef}
            tabIndex={-1}
            className="flex items-center gap-2 text-sm font-semibold text-fg focus:outline-none"
          >
            <MailCheck className="size-4 text-primary" aria-hidden="true" />
            {t("newsletter.pending.title")}
          </p>
          <p className="text-xs text-fg-muted">
            {t("newsletter.pending.body", { email: subscription.email })}
          </p>
          <Button size="sm" onClick={confirm}>
            {t("newsletter.pending.demo")}
          </Button>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <button
              type="button"
              className={linkButton}
              onClick={() => toast.info(t("newsletter.pending.resent"))}
            >
              {t("newsletter.pending.resend")}
            </button>
            <button
              type="button"
              className={linkButton}
              onClick={() => {
                focusNext.current = true;
                useNewsletterStore.getState().forget();
              }}
            >
              {t("newsletter.pending.change")}
            </button>
          </div>
        </div>
      )}

      {status === "confirmed" && subscription && (
        <div className="flex animate-fade-in flex-col gap-2.5 rounded-xl border border-success/30 bg-success-soft/50 p-4">
          <p
            ref={headingRef}
            tabIndex={-1}
            className="flex items-center gap-2 text-sm font-semibold text-fg focus:outline-none"
          >
            <Check className="size-4 text-success" aria-hidden="true" />
            {t("newsletter.confirmed.title")}
          </p>
          <p className="text-xs text-fg-muted">
            {already
              ? t("newsletter.already", { email: subscription.email })
              : t("newsletter.confirmed.body")}
          </p>
          <WelcomeCode />
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-subtle">
            {t("newsletter.subscribedAs", { email: subscription.email })}
            <button
              type="button"
              className={linkButton}
              onClick={() => {
                focusNext.current = true;
                useNewsletterStore.getState().unsubscribe(subscription.email);
                syncCustomerMarketing(subscription.email, false);
                setAlready(false);
                toast.info(t("newsletter.unsubscribed"));
              }}
            >
              {t("newsletter.unsubscribe")}
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
