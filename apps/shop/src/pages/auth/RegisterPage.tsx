import { useCallback, useId, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Gift, UserPlus } from "lucide-react";
import { Trans, useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { safeRedirect } from "@nb/platform/lib/redirect";
import { firstName } from "@nb/commerce/account";
import { PasswordInput, PasswordStrength } from "@nb/commerce/account/ui";
import { GoogleSignIn } from "@nb/commerce/account/google";
import { Alert, Button, Checkbox, Field, Input, toast } from "@nb/ui";
import { findCustomerByReferral, useCustomersStore, type Customer } from "@/entities/customer";
import {
  register,
  validateRegistration,
  type RegistrationErrors,
  type RegistrationInput,
} from "@/entities/customer/api/auth";
import { WELCOME_BONUS } from "@/entities/loyalty";
import { welcomeCustomer } from "@/features/checkout-place-order/welcome";
import { ErrorSummary } from "@/widgets/error-summary/ErrorSummary";
import { useGoogleSignIn } from "./model/useGoogleSignIn";
import { AuthHeading, Divider } from "./ui/AuthParts";

const FIELD_ORDER: Array<keyof RegistrationInput> = [
  "name",
  "email",
  "password",
  "birthDate",
  "referralCode",
];

const LABELS: Record<keyof RegistrationInput, MessageKey> = {
  name: "auth.register.name",
  email: "common.email",
  password: "auth.register.password",
  birthDate: "auth.register.birthDate",
  referralCode: "auth.register.referral",
  marketing: "auth.register.marketing",
  phone: "auth.register.phone",
};

export default function RegisterPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t("auth.register.title"),
    description: t("auth.register.metaDescription"),
    noIndex: true,
  });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get("redirect"), "/account");
  const prefix = useId();
  const customers = useCustomersStore((state) => state.customers);
  const [values, setValues] = useState<Required<Omit<RegistrationInput, "phone">>>({
    name: "",
    email: "",
    password: "",
    marketing: false,
    birthDate: "",
    referralCode: searchParams.get("ref")?.toUpperCase() ?? "",
  });
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now] = useState(() => new Date());
  const referrer = useMemo(
    () =>
      values.referralCode.trim() ? findCustomerByReferral(customers, values.referralCode) : null,
    [customers, values.referralCode]
  );

  const finish = useCallback(
    (customer: Customer) => {
      toast.success(t("auth.register.success", { name: firstName(customer.name) }), {
        description: t("auth.register.successBody"),
      });
      void navigate(redirectTo, { replace: true });
    },
    [navigate, redirectTo, t]
  );
  const google = useGoogleSignIn(finish);

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors(({ [key]: _removed, ...rest }) => rest);
  };
  const id = (key: keyof RegistrationInput) => `${prefix}-${key}`;
  const error = (key: keyof RegistrationInput) => (errors[key] ? t(errors[key]!) : undefined);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const found = validateRegistration(values, customers, now);
    setErrors(found);
    const first = FIELD_ORDER.find((key) => found[key]);
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    setBusy(true);
    const result = await register(values);
    if (!result.ok) {
      setBusy(false);
      setErrors(result.errors);
      const failed = FIELD_ORDER.find((key) => result.errors[key]);
      if (failed) document.getElementById(id(failed))?.focus();
      return;
    }
    welcomeCustomer(result.customer, "password");
    finish(result.customer);
  };

  const summary = submitted
    ? FIELD_ORDER.filter((key) => errors[key]).map((key) => ({
        id: id(key),
        label: t(LABELS[key]),
        error: t(errors[key]!),
      }))
    : [];

  return (
    <div>
      <AuthHeading
        title={t("auth.register.title")}
        subtitle={t("auth.register.subtitle", { points: WELCOME_BONUS })}
      />
      <ErrorSummary items={summary} />

      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        className="flex animate-fade-up flex-col gap-4"
      >
        <Field id={id("name")} label={t("auth.register.name")} error={error("name")} required>
          <Input
            autoComplete="name"
            value={values.name}
            maxLength={80}
            onChange={(event) => set("name", event.target.value)}
          />
        </Field>
        <Field id={id("email")} label={t("common.email")} error={error("email")} required>
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            value={values.email}
            maxLength={120}
            onChange={(event) => set("email", event.target.value)}
          />
        </Field>
        <Field
          id={id("password")}
          label={t("auth.register.password")}
          error={error("password")}
          required
        >
          <PasswordInput
            autoComplete="new-password"
            value={values.password}
            maxLength={128}
            onChange={(event) => set("password", event.target.value)}
          />
        </Field>
        <PasswordStrength password={values.password} className="-mt-1" />
        <Field
          id={id("birthDate")}
          label={t("auth.register.birthDate")}
          hint={t("auth.register.birthDateHint")}
          error={error("birthDate")}
        >
          <Input
            type="date"
            autoComplete="bday"
            value={values.birthDate}
            onChange={(event) => set("birthDate", event.target.value)}
          />
        </Field>
        <Field
          id={id("referralCode")}
          label={t("auth.register.referral")}
          hint={t("auth.register.referralHint")}
          error={error("referralCode")}
        >
          <Input
            value={values.referralCode}
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            className="uppercase"
            onChange={(event) => set("referralCode", event.target.value.toUpperCase())}
          />
        </Field>
        {referrer && !errors.referralCode && (
          <p
            className="-mt-2 flex items-center gap-2 text-sm font-medium text-success"
            role="status"
          >
            <Gift className="size-4" aria-hidden="true" />
            {t("auth.register.referredBy", { name: firstName(referrer.name) })}
          </p>
        )}
        <Checkbox
          checked={values.marketing}
          onChange={(event) => set("marketing", event.target.checked)}
          label={t("auth.register.marketing")}
          description={t("auth.register.marketingHint")}
        />
        <p className="text-xs text-fg-muted">
          <Trans
            k="auth.register.terms"
            tags={{
              terms: (children) => (
                <Link to="/policies/terms" className="font-medium text-primary hover:underline">
                  {children}
                </Link>
              ),
              privacy: (children) => (
                <Link to="/policies/privacy" className="font-medium text-primary hover:underline">
                  {children}
                </Link>
              ),
            }}
          />
        </p>
        <Button
          type="submit"
          size="lg"
          loading={busy}
          icon={<UserPlus aria-hidden="true" />}
          className="w-full"
        >
          {busy ? t("auth.register.submitting") : t("auth.register.submit")}
        </Button>
      </form>

      <Divider>{t("common.or_continueWith")}</Divider>
      <GoogleSignIn
        text="signup_with"
        onCredential={google.onCredential}
        onError={google.onError}
      />

      <Alert tone="info" className="mt-6">
        {t("cart.promo.welcomeHint")}
      </Alert>

      <p className="mt-6 text-center text-sm text-fg-muted">
        <Trans
          k="auth.register.haveAccount"
          tags={{
            login: (children) => (
              <Link to="/login" className="font-medium text-primary hover:underline">
                {children}
              </Link>
            ),
          }}
        />
      </p>
    </div>
  );
}
