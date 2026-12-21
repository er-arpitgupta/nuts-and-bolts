import { useId, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { simulateLatency } from "@nb/platform/lib/async";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { Alert, Button, Field, Input, Select, Textarea } from "@nb/ui";
import {
  CONTACT_FIELDS,
  COMPANY_MAX,
  createReference,
  EMPTY_CONTACT,
  MESSAGE_MAX,
  MESSAGE_MIN,
  validateContactForm,
  type ContactErrors,
  type ContactFormValues,
} from "./model";

export interface SentMessage {
  reference: string;
  name: string;
  email: string;
}

/**
 * Contact form with client-side validation; sending is simulated. `topics` are the storefront's
 * reasons for getting in touch (labels: `contact.topic.<topic>`); `defaults` pre-fills the
 * signed-in customer's details. The company field is optional and can be hidden.
 */
export function ContactForm({
  topics,
  showCompany = true,
  defaults,
  onSent,
}: {
  topics: readonly string[];
  showCompany?: boolean;
  defaults?: {
    name?: string | undefined;
    email?: string | undefined;
    company?: string | undefined;
  };
  onSent: (message: SentMessage) => void;
}) {
  const { t, formatNumber } = useI18n();
  const prefix = useId();
  const [values, setValues] = useState<ContactFormValues>(() => ({
    ...EMPTY_CONTACT,
    name: defaults?.name ?? "",
    email: defaults?.email ?? "",
    company: defaults?.company ?? "",
  }));
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);

  const setValue = (key: keyof ContactFormValues, value: string) => {
    const next = { ...values, [key]: value } as ContactFormValues;
    setValues(next);
    // After the first submit, errors update live so people see when a field is fixed.
    if (submitted) setErrors(validateContactForm(next, topics));
  };
  const set = (key: keyof ContactFormValues) => (event: { target: { value: string } }) =>
    setValue(key, event.target.value);
  const field = (key: keyof ContactFormValues) => ({
    id: `${prefix}-${key}`,
    error: errors[key] ? t(errors[key], { count: MESSAGE_MIN }) : undefined,
  });

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const next = validateContactForm(values, topics);
    setErrors(next);
    const first = CONTACT_FIELDS.find((key) => next[key]);
    if (first) {
      document.getElementById(`${prefix}-${first}`)?.focus();
      return;
    }
    setSending(true);
    await simulateLatency(900);
    setSending(false);
    onSent({ reference: createReference(), name: values.name.trim(), email: values.email.trim() });
  };

  const errorCount = Object.keys(errors).length;
  const length = values.message.trim().length;

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="flex flex-col gap-4"
      aria-busy={sending || undefined}
    >
      {submitted && errorCount > 0 && (
        <Alert tone="danger">{t("validation.fixErrors", { count: errorCount })}</Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field {...field("name")} label={t("contact.form.name")} required>
          <Input autoComplete="name" value={values.name} onChange={set("name")} maxLength={80} />
        </Field>
        <Field {...field("email")} label={t("contact.form.email")} required>
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            value={values.email}
            onChange={set("email")}
          />
        </Field>
        {showCompany && (
          <Field {...field("company")} label={t("contact.form.company")}>
            <Input
              autoComplete="organization"
              value={values.company}
              onChange={set("company")}
              maxLength={COMPANY_MAX}
            />
          </Field>
        )}
        <Field
          {...field("topic")}
          label={t("contact.form.topic")}
          required
          className={showCompany ? undefined : "sm:col-span-2"}
        >
          <Select
            value={values.topic}
            onValueChange={(topic) => setValue("topic", topic)}
            placeholder={t("contact.form.topicPlaceholder")}
            options={topics.map((topic) => ({
              value: topic,
              label: t(`contact.topic.${topic}` as MessageKey),
            }))}
          />
        </Field>
        <Field
          {...field("orderNumber")}
          label={t("contact.form.orderNumber")}
          hint={t("contact.form.orderNumberHint")}
          className="sm:col-span-2"
        >
          <Input
            value={values.orderNumber}
            onChange={set("orderNumber")}
            maxLength={30}
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
        <Field
          {...field("message")}
          label={t("contact.form.message")}
          hint={t("contact.form.messageHint", { min: MESSAGE_MIN, max: MESSAGE_MAX })}
          required
          className="sm:col-span-2"
        >
          <Textarea
            rows={6}
            value={values.message}
            onChange={set("message")}
            maxLength={MESSAGE_MAX + 200}
          />
        </Field>
      </div>
      <div className="-mt-2 flex justify-end">
        <span
          aria-hidden="true"
          className={cn(
            "text-xs tabular-nums",
            length > MESSAGE_MAX
              ? "font-medium text-danger"
              : length > MESSAGE_MAX - 100
                ? "text-warning"
                : "text-fg-subtle"
          )}
        >
          {t("contact.form.counter", {
            count: formatNumber(length),
            max: formatNumber(MESSAGE_MAX),
          })}
        </span>
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-fg-subtle">{t("common.requiredNote")}</p>
        <Button
          type="submit"
          size="lg"
          loading={sending}
          icon={<Send className="flip-rtl" aria-hidden="true" />}
        >
          {sending ? t("contact.form.sending") : t("contact.form.submit")}
        </Button>
      </div>
    </form>
  );
}
