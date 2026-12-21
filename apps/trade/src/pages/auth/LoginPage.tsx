import { useId, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { LogIn } from "lucide-react";
import { APP_NAME } from "@nb/platform/config/env";
import { Trans, useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { safeRedirect } from "@nb/platform/lib/redirect";
import { Alert, Button, Checkbox, Field, Input, toast } from "@nb/ui";
import { firstName, isValidEmail, type AuthResult } from "@/entities/user";
import { PasswordInput } from "@nb/commerce/account/ui";
import { signIn as signInWithPassword } from "@/features/auth/sign-in";
import type { DemoAccount } from "./model/demo";
import { AuthHeading } from "./ui/AuthParts";
import { DemoAccounts } from "./ui/DemoAccounts";

type Pending = "form" | DemoAccount["id"] | null;

/** Errors that come with a next step: application status, or a password reset. */
const ERROR_LINKS: Partial<Record<MessageKey, { to: string; label: MessageKey }>> = {
  "auth.applicationPending": { to: "/register/status", label: "apply.status.check" },
  "auth.applicationRejected": { to: "/register/status", label: "apply.status.check" },
  "auth.passwordNotSet": { to: "/forgot-password", label: "auth.login.forgot" },
};

export default function LoginPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t("auth.login.title"),
    description: t("auth.login.subtitle"),
    noIndex: true,
  });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const redirectTo = safeRedirect(redirectParam, "/account");
  const emailId = useId();
  const passwordId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: MessageKey; password?: MessageKey }>({});
  const [formError, setFormError] = useState<MessageKey | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  const finish = (result: AuthResult) => {
    if (!result.ok) {
      setFormError(result.error ?? "auth.invalidCredentials");
      setPending(null);
      return;
    }
    toast.success(t("auth.login.welcome", { name: firstName(result.user.name) }));
    void navigate(redirectTo, { replace: true });
  };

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
    finish(await signInWithPassword({ ...credentials, remember }));
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void signIn({ email, password }, "form");
  };

  const onDemo = (account: DemoAccount) => {
    setEmail(account.email);
    setPassword(account.password);
    void signIn(account, account.id);
  };

  const busy = pending !== null;
  const errorLink = formError ? ERROR_LINKS[formError] : undefined;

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
          tone={errorLink ? "warning" : "danger"}
          title={t("auth.login.failedTitle")}
          className="mb-5"
        >
          {t(formError)}
          {errorLink && (
            <Link
              to={errorLink.to}
              className="mt-1.5 block w-max font-medium text-primary underline-offset-2 hover:underline"
            >
              {t(errorLink.label)}
            </Link>
          )}
        </Alert>
      )}

      <form
        noValidate
        onSubmit={onSubmit}
        className="flex animate-fade-up flex-col gap-4"
        aria-busy={busy || undefined}
      >
        <Field
          id={emailId}
          label={t("auth.fields.email")}
          error={errors.email && t(errors.email)}
          required
        >
          <Input
            type="email"
            name="email"
            autoComplete="username"
            inputMode="email"
            placeholder={t("auth.fields.emailPlaceholder")}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field
          id={passwordId}
          label={t("auth.fields.password")}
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
          <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
            {t("auth.login.forgot")}
          </Link>
        </div>
        <Button
          type="submit"
          size="lg"
          loading={pending === "form"}
          disabled={busy}
          icon={<LogIn aria-hidden="true" />}
          className="mt-1 w-full"
        >
          {pending === "form" ? t("auth.login.submitting") : t("auth.login.submit")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-fg-muted">
        <Trans
          k="auth.login.noAccount"
          values={{ app: APP_NAME }}
          tags={{
            register: (children) => (
              <Link to="/register" className="font-medium text-primary hover:underline">
                {children}
              </Link>
            ),
          }}
        />
      </p>
      <p className="mt-2 text-center text-sm text-fg-muted">
        <Link to="/register/status" className="font-medium text-primary hover:underline">
          {t("apply.status.check")}
        </Link>
      </p>

      <DemoAccounts onSelect={onDemo} pendingId={pending} disabled={busy} />
    </div>
  );
}
