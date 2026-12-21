import { useCallback, useId, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { LogIn } from "lucide-react";
import { Trans, useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { safeRedirect } from "@nb/platform/lib/redirect";
import { firstName, isValidEmail } from "@nb/commerce/account";
import { PasswordInput } from "@nb/commerce/account/ui";
import { GoogleSignIn } from "@nb/commerce/account/google";
import { Alert, Button, Checkbox, Field, Input, SegmentedControl, toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import type { Customer } from "@/entities/customer";
import { lockedFor, signInWithPassword } from "@/entities/customer/api/auth";
import { DEMO_PASSWORD, type DemoAccount } from "./model/demo";
import { useCountdown } from "./model/useCountdown";
import { useGoogleSignIn } from "./model/useGoogleSignIn";
import { AuthHeading, Divider } from "./ui/AuthParts";
import { DemoAccounts } from "./ui/DemoAccounts";
import { OtpSignIn } from "./ui/OtpSignIn";

type Method = "password" | "code";
type Pending = "form" | DemoAccount["id"] | null;

export default function LoginPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t("auth.login.title"),
    description: t("auth.login.metaDescription"),
    noIndex: true,
  });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const redirectTo = safeRedirect(redirectParam, "/account");
  const emailId = useId();
  const passwordId = useId();

  const [method, setMethod] = useState<Method>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: MessageKey; password?: MessageKey }>({});
  const [formError, setFormError] = useState<MessageKey | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const lockSeconds = useCountdown(lockedUntil);

  const finish = useCallback(
    (customer: Customer) => {
      toast.success(t("auth.login.welcome", { name: firstName(customer.name) }));
      void navigate(redirectTo, { replace: true });
    },
    [navigate, redirectTo, t]
  );
  const google = useGoogleSignIn(finish, remember);

  const signIn = async (
    credentials: { email: string; password: string },
    source: Exclude<Pending, null>
  ) => {
    const next: typeof errors = {};
    if (!credentials.email.trim()) next.email = "validation.required";
    else if (!isValidEmail(credentials.email)) next.email = "validation.email";
    if (!credentials.password) next.password = "validation.required";
    setErrors(next);
    setFormError(null);
    if (next.email || next.password) {
      document.getElementById(next.email ? emailId : passwordId)?.focus();
      return;
    }
    setPending(source);
    const result = await signInWithPassword({ ...credentials, remember });
    setPending(null);
    if (!result.ok) {
      setFormError(result.error);
      if (result.error === "auth.error.locked")
        setLockedUntil(Date.now() + (result.retryAfterMs ?? lockedFor(credentials.email)));
      return;
    }
    track("login", { method: "password" });
    finish(result.customer);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void signIn({ email, password }, "form");
  };

  const onDemo = (account: DemoAccount) => {
    setMethod("password");
    setEmail(account.email);
    setPassword(DEMO_PASSWORD);
    void signIn({ email: account.email, password: DEMO_PASSWORD }, account.id);
  };

  const busy = pending !== null;
  const locked = lockSeconds > 0;
  const fromCheckout = redirectTo.startsWith("/checkout");

  return (
    <div>
      <AuthHeading title={t("auth.login.title")} subtitle={t("auth.login.subtitle")} />

      {redirectParam && !formError && (
        <Alert tone="info" className="mb-5">
          {t("errors.signInRequired")}
        </Alert>
      )}
      {formError && (
        <Alert
          tone={formError === "auth.error.locked" ? "warning" : "danger"}
          title={t("auth.error.title")}
          className="mb-5"
        >
          {t(formError)}
          {formError === "auth.error.noPassword" && (
            <Link
              to="/forgot-password"
              className="mt-1.5 block w-max font-medium text-primary underline-offset-2 hover:underline"
            >
              {t("auth.login.forgot")}
            </Link>
          )}
        </Alert>
      )}

      <SegmentedControl<Method>
        label={t("auth.login.method")}
        value={method}
        onValueChange={(next) => {
          setMethod(next);
          setFormError(null);
        }}
        options={[
          { value: "password", label: t("auth.login.methodPassword") },
          { value: "code", label: t("auth.login.methodCode") },
        ]}
        className="mb-5 w-full [&>button]:flex-1"
      />

      {method === "code" ? (
        <OtpSignIn initialEmail={email} remember={remember} onSignedIn={finish} />
      ) : (
        <form
          noValidate
          onSubmit={onSubmit}
          className="flex animate-fade-in flex-col gap-4"
          aria-busy={busy || undefined}
        >
          <Field
            id={emailId}
            label={t("common.email")}
            error={errors.email && t(errors.email)}
            required
          >
            <Input
              type="email"
              name="email"
              autoComplete="username"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field
            id={passwordId}
            label={t("auth.login.password")}
            error={errors.password && t(errors.password)}
            required
          >
            <PasswordInput
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <Checkbox
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              label={t("auth.login.remember")}
              description={t("auth.login.rememberHint")}
            />
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-primary hover:underline"
            >
              {t("auth.login.forgot")}
            </Link>
          </div>
          <Button
            type="submit"
            size="lg"
            loading={pending === "form"}
            disabled={busy || locked}
            icon={<LogIn aria-hidden="true" />}
            className="mt-1 w-full"
          >
            {locked
              ? t("auth.login.lockedFor", { seconds: lockSeconds })
              : pending === "form"
                ? t("auth.login.submitting")
                : t("auth.login.submit")}
          </Button>
        </form>
      )}

      <Divider>{t("common.or_continueWith")}</Divider>
      <GoogleSignIn
        text="signin_with"
        onCredential={google.onCredential}
        onError={google.onError}
      />

      <p className="mt-6 text-center text-sm text-fg-muted">
        <Trans
          k="auth.login.noAccount"
          tags={{
            register: (children) => (
              <Link
                to={
                  redirectParam
                    ? `/register?redirect=${encodeURIComponent(redirectTo)}`
                    : "/register"
                }
                className="font-medium text-primary hover:underline"
              >
                {children}
              </Link>
            ),
          }}
        />
      </p>
      {fromCheckout && (
        <p className="mt-2 text-center text-sm text-fg-muted">
          <Trans
            k="auth.login.guestCheckout"
            tags={{
              guest: (children) => (
                <Link to="/checkout" className="font-medium text-primary hover:underline">
                  {children}
                </Link>
              ),
            }}
          />
        </p>
      )}

      <DemoAccounts
        onSelect={onDemo}
        pendingId={pending === "form" ? null : pending}
        disabled={busy}
      />
    </div>
  );
}
