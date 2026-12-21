import { useId, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Alert, Button, Field, Input, buttonVariants } from "@nb/ui";
import { requestPasswordReset } from "@/entities/user";
import { AuthHeading } from "./ui/AuthParts";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t("auth.forgot.title"),
    description: t("auth.forgot.subtitle"),
    noIndex: true,
  });
  const emailId = useId();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<MessageKey | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setError("validation.required");
      document.getElementById(emailId)?.focus();
      return;
    }
    setError(null);
    setPending(true);
    const result = await requestPasswordReset(email.trim());
    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "validation.email");
      document.getElementById(emailId)?.focus();
      return;
    }
    setSentTo(email.trim());
  };

  const backLink = (
    <Link to="/login" className={buttonVariants({ variant: "ghost", className: "mt-6 w-full" })}>
      <ArrowLeft className="flip-rtl" aria-hidden="true" />
      {t("auth.forgot.backToSignIn")}
    </Link>
  );

  if (sentTo) {
    return (
      <div className="animate-fade-up" role="status">
        <AuthHeading
          icon={<MailCheck />}
          title={t("auth.forgot.sentTitle")}
          subtitle={t("auth.forgot.sentBody", { email: sentTo })}
        />
        <Alert tone="info">{t("auth.forgot.sentHint")}</Alert>
        <p className="mt-4 text-xs text-fg-subtle">{t("auth.forgot.demoNote")}</p>
        <Button
          variant="secondary"
          className="mt-6 w-full"
          onClick={() => {
            setSentTo(null);
            setEmail("");
          }}
        >
          {t("auth.forgot.tryAnother")}
        </Button>
        {backLink}
      </div>
    );
  }

  return (
    <div>
      <AuthHeading
        icon={<KeyRound />}
        title={t("auth.forgot.title")}
        subtitle={t("auth.forgot.subtitle")}
      />
      <form
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="flex animate-fade-up flex-col gap-4"
      >
        <Field id={emailId} label={t("auth.fields.email")} error={error && t(error)} required>
          <Input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder={t("auth.fields.emailPlaceholder")}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoFocus
          />
        </Field>
        <Button type="submit" size="lg" loading={pending} className="w-full">
          {t("auth.forgot.submit")}
        </Button>
      </form>
      {backLink}
    </div>
  );
}
