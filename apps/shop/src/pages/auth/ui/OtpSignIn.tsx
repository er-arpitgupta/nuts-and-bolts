import { useId, useState, type FormEvent } from "react";
import { KeyRound, Mail } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { isValidEmail } from "@nb/commerce/account";
import { Alert, Button, Field, Input, toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import type { Customer } from "@/entities/customer";
import { CODE_LENGTH, requestCode, signInWithCode } from "@/entities/customer/api/auth";
import { welcomeCustomer } from "@/features/checkout-place-order/welcome";
import { useCountdown } from "../model/useCountdown";

/**
 * Passwordless sign-in: the customer asks for a 6-digit code by e-mail (shown in a toast in the
 * demo), then enters it. Unknown addresses get a new passwordless account.
 */
export function OtpSignIn({
  initialEmail,
  remember,
  onSignedIn,
}: {
  initialEmail: string;
  remember: boolean;
  onSignedIn: (customer: Customer) => void;
}) {
  const { t } = useI18n();
  const emailId = useId();
  const codeId = useId();
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const resendIn = useCountdown(resendAt);

  const send = async () => {
    if (!email.trim() || !isValidEmail(email)) {
      setError(email.trim() ? "validation.email" : "validation.required");
      document.getElementById(emailId)?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    const result = await requestCode(email, "signin");
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setResendAt(result.resendAt);
    setPhase("code");
    setCode("");
    if (result.code)
      toast.info(t("auth.code.demoToast", { code: result.code }), {
        description: t("auth.code.demoToastBody"),
        duration: 20_000,
      });
    window.setTimeout(() => document.getElementById(codeId)?.focus(), 50);
  };

  const verify = async () => {
    if (!new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code)) {
      setError("auth.code.format");
      document.getElementById(codeId)?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    const result = await signInWithCode({ email, code, remember });
    if (!result.ok) {
      setBusy(false);
      setError(result.error);
      document.getElementById(codeId)?.focus();
      return;
    }
    if (result.created) {
      welcomeCustomer(result.customer, "otp");
      toast.success(t("auth.code.created", { email: result.customer.email }));
    } else track("login", { method: "otp" });
    onSignedIn(result.customer);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void (phase === "email" ? send() : verify());
  };

  return (
    <form noValidate onSubmit={submit} className="flex animate-fade-in flex-col gap-4">
      {phase === "email" ? (
        <>
          <p className="text-sm text-fg-muted">{t("auth.code.intro")}</p>
          <Field
            id={emailId}
            label={t("common.email")}
            error={error ? t(error) : undefined}
            required
          >
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
            />
          </Field>
          <Button
            type="submit"
            size="lg"
            loading={busy}
            icon={<Mail aria-hidden="true" />}
            className="w-full"
          >
            {busy ? t("auth.code.sending") : t("auth.code.send")}
          </Button>
        </>
      ) : (
        <>
          <Alert tone="info">{t("auth.code.sentTo", { email })}</Alert>
          <Field
            id={codeId}
            label={t("auth.code.label")}
            hint={t("auth.code.hint")}
            error={error ? t(error) : undefined}
            required
          >
            <Input
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH));
                setError(null);
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={CODE_LENGTH}
              className="font-mono text-lg tracking-[0.4em]"
            />
          </Field>
          <Button
            type="submit"
            size="lg"
            loading={busy}
            icon={<KeyRound aria-hidden="true" />}
            className="w-full"
          >
            {busy ? t("auth.code.verifying") : t("auth.code.verify")}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <Button
              variant="link"
              size="sm"
              disabled={resendIn > 0 || busy}
              onClick={() => void send()}
            >
              {resendIn > 0
                ? t("auth.code.resendIn", { seconds: resendIn })
                : t("auth.code.resend")}
            </Button>
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                setPhase("email");
                setError(null);
              }}
            >
              {t("auth.code.changeEmail")}
            </Button>
          </div>
        </>
      )}
    </form>
  );
}
