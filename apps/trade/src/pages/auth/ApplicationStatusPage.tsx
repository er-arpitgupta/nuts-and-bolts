import { useEffect, useId, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";
import { ArrowLeft, FileSearch } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Alert, Button, Field, Input, buttonVariants } from "@nb/ui";
import { isValidEmail } from "@/entities/user";
import {
  checkApplicationStatus,
  isValidReference,
  normalizeReference,
  type TradeApplication,
} from "@/entities/application";
import { AuthHeading } from "./ui/AuthParts";
import { ApplicationStatusCard } from "./ui/ApplicationStatusCard";

type Errors = Partial<Record<"email" | "reference", MessageKey>>;

/** `/register/status`: applicants follow their trade-account application with email + reference. */
export default function ApplicationStatusPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t("apply.status.title"),
    description: t("apply.status.subtitle"),
    noIndex: true,
  });
  const prefix = useId();
  // Coming from the confirmation screen: both values are passed in the history state.
  const prefill = (useLocation().state ?? {}) as { email?: string; reference?: string };
  const [email, setEmail] = useState(prefill.email ?? "");
  const [reference, setReference] = useState(prefill.reference ?? "");
  const [errors, setErrors] = useState<Errors>({});
  /** undefined: not looked up yet; null: no match. */
  const [result, setResult] = useState<TradeApplication | null | undefined>(undefined);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!prefill.email || !prefill.reference) return;
    let active = true;
    void checkApplicationStatus(prefill.email, prefill.reference).then((found) => {
      if (active) setResult(found);
    });
    return () => {
      active = false;
    };
  }, [prefill.email, prefill.reference]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!email.trim()) next.email = "validation.required";
    else if (!isValidEmail(email)) next.email = "validation.email";
    if (!reference.trim()) next.reference = "validation.required";
    else if (!isValidReference(reference)) next.reference = "apply.status.referenceInvalid";
    setErrors(next);
    if (next.email || next.reference) {
      document.getElementById(`${prefix}-${next.email ? "email" : "reference"}`)?.focus();
      return;
    }
    setPending(true);
    const found = await checkApplicationStatus(email, reference);
    setPending(false);
    setResult(found);
  };

  const reset = () => {
    setResult(undefined);
    setReference("");
    setTimeout(() => document.getElementById(`${prefix}-reference`)?.focus());
  };

  return (
    <div>
      <AuthHeading
        icon={<FileSearch />}
        title={t("apply.status.title")}
        subtitle={t("apply.status.subtitle")}
      />

      {result ? (
        <ApplicationStatusCard application={result} onReset={reset} />
      ) : (
        <>
          {result === null && (
            <Alert tone="danger" title={t("apply.status.notFoundTitle")} className="mb-5">
              {t("apply.status.notFound")}
            </Alert>
          )}
          <form
            noValidate
            onSubmit={(event) => void onSubmit(event)}
            className="flex animate-fade-up flex-col gap-4"
            aria-busy={pending || undefined}
          >
            <Field
              id={`${prefix}-email`}
              label={t("auth.fields.email")}
              error={errors.email && t(errors.email)}
              required
            >
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={t("auth.fields.emailPlaceholder")}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Field
              id={`${prefix}-reference`}
              label={t("apply.status.reference")}
              hint={t("apply.status.referenceHint")}
              error={errors.reference && t(errors.reference)}
              required
            >
              <Input
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                onBlur={() => setReference((value) => normalizeReference(value))}
                autoCapitalize="characters"
                spellCheck={false}
                className="font-mono"
                dir="ltr"
              />
            </Field>
            <Button type="submit" size="lg" loading={pending} className="w-full">
              {t("apply.status.submit")}
            </Button>
          </form>
        </>
      )}

      <div className="mt-6 flex flex-col gap-2">
        <Link to="/register" className={buttonVariants({ variant: "ghost", className: "w-full" })}>
          {t("nav.register")}
        </Link>
        <Link to="/login" className={buttonVariants({ variant: "ghost", className: "w-full" })}>
          <ArrowLeft className="flip-rtl" aria-hidden="true" />
          {t("auth.forgot.backToSignIn")}
        </Link>
      </div>
    </div>
  );
}
