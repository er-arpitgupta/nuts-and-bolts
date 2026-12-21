import { useId, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, KeyRound } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { isValidEmail, validatePassword } from "@nb/commerce/account";
import { PasswordInput, PasswordStrength } from "@nb/commerce/account/ui";
import { Alert, Button, Field, Input, toast } from "@nb/ui";
import { CODE_LENGTH, requestCode, resetPassword } from "@/entities/customer/api/auth";
import { useCountdown } from "./model/useCountdown";
import { AuthHeading } from "./ui/AuthParts";

type Errors = Partial<Record<"email" | "code" | "password" | "confirm", MessageKey>>;

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t("auth.forgot.title"),
    description: t("auth.forgot.metaDescription"),
    noIndex: true,
  });
  const navigate = useNavigate();
  const prefix = useId();
  const [phase, setPhase] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const resendIn = useCountdown(resendAt);
  const id = (key: keyof Errors) => `${prefix}-${key}`;
  const fail = (next: Errors) => {
    setErrors(next);
    const first = (["email", "code", "password", "confirm"] as const).find((key) => next[key]);
    if (first) document.getElementById(id(first))?.focus();
  };

  const send = async () => {
    if (!email.trim() || !isValidEmail(email))
      return fail({ email: email.trim() ? "validation.email" : "validation.required" });
    setBusy(true);
    const result = await requestCode(email, "reset");
    setBusy(false);
    if (!result.ok) return fail({ email: result.error });
    setErrors({});
    setResendAt(result.resendAt);
    setPhase("reset");
    if (result.code)
      toast.info(t("auth.code.demoToast", { code: result.code }), {
        description: t("auth.code.demoToastBody"),
        duration: 20_000,
      });
    window.setTimeout(() => document.getElementById(id("code"))?.focus(), 50);
  };

  const reset = async () => {
    const next: Errors = {};
    if (!new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code)) next.code = "auth.code.format";
    const policy = validatePassword(password)[0];
    if (policy) next.password = policy;
    if (!confirm) next.confirm = "validation.required";
    else if (confirm !== password) next.confirm = "validation.passwordMatch";
    if (Object.keys(next).length) return fail(next);
    setBusy(true);
    const result = await resetPassword({ email, code, password });
    setBusy(false);
    if (!result.ok)
      return fail(
        result.error.startsWith("validation.") ? { password: result.error } : { code: result.error }
      );
    toast.success(t("auth.forgot.done"));
    void navigate("/login", { replace: true });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void (phase === "email" ? send() : reset());
  };

  return (
    <div>
      <AuthHeading
        icon={<KeyRound />}
        title={t("auth.forgot.title")}
        subtitle={t("auth.forgot.subtitle")}
      />
      <p className="mb-4 text-xs font-medium text-fg-subtle uppercase">
        {t("auth.forgot.step", { step: phase === "email" ? 1 : 2, total: 2 })}
      </p>
      <form
        noValidate
        onSubmit={submit}
        className="flex animate-fade-in flex-col gap-4"
        key={phase}
      >
        {phase === "email" ? (
          <>
            <Field
              id={id("email")}
              label={t("common.email")}
              error={errors.email && t(errors.email)}
              required
            >
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Button type="submit" size="lg" loading={busy} className="w-full">
              {t("auth.forgot.send")}
            </Button>
          </>
        ) : (
          <>
            <Alert tone="info">{t("auth.forgot.sent", { email })}</Alert>
            <Field
              id={id("code")}
              label={t("auth.code.label")}
              error={errors.code && t(errors.code)}
              required
            >
              <Input
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))
                }
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={CODE_LENGTH}
                className="font-mono text-lg tracking-[0.4em]"
              />
            </Field>
            <input type="email" autoComplete="username" value={email} readOnly hidden />
            <Field
              id={id("password")}
              label={t("auth.forgot.newPassword")}
              error={errors.password && t(errors.password)}
              required
            >
              <PasswordInput
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>
            <PasswordStrength password={password} className="-mt-1" />
            <Field
              id={id("confirm")}
              label={t("auth.forgot.confirmPassword")}
              error={errors.confirm && t(errors.confirm)}
              required
            >
              <PasswordInput
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </Field>
            <Button type="submit" size="lg" loading={busy} className="w-full">
              {busy ? t("auth.forgot.submitting") : t("auth.forgot.submit")}
            </Button>
            <Button
              variant="link"
              size="sm"
              className="self-start"
              disabled={resendIn > 0 || busy}
              onClick={() => void send()}
            >
              {resendIn > 0
                ? t("auth.code.resendIn", { seconds: resendIn })
                : t("auth.code.resend")}
            </Button>
          </>
        )}
      </form>
      <Link
        to="/login"
        className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-fg"
      >
        <ArrowLeft className="size-4 flip-rtl" aria-hidden="true" />
        {t("auth.forgot.backToLogin")}
      </Link>
    </div>
  );
}
