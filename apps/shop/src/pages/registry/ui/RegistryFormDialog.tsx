import { useId, useState, type FormEvent } from "react";
import { useI18n } from "@nb/platform/i18n";
import { toDateInputValue } from "@nb/platform/lib/date";
import { Button, Dialog, Field, Input, Radio, Select, Textarea, toast } from "@nb/ui";
import {
  EMPTY_REGISTRY_INPUT,
  REGISTRY_EVENTS,
  REGISTRY_LIMITS,
  REGISTRY_PRIVACY,
  useRegistryStore,
  validateRegistry,
  type Registry,
  type RegistryErrors,
  type RegistryInput,
} from "@/entities/registry";

const FIELDS: Array<keyof RegistryInput> = [
  "title",
  "hosts",
  "eventType",
  "eventDate",
  "city",
  "message",
];

const inputFrom = (registry: Registry | null, hosts: string): RegistryInput =>
  registry
    ? {
        hosts: registry.hosts,
        title: registry.title,
        eventType: registry.eventType,
        eventDate: registry.eventDate,
        message: registry.message,
        city: registry.city,
        privacy: registry.privacy,
      }
    : { ...EMPTY_REGISTRY_INPUT, hosts };

/** Create or edit a registry's details (occasion, date, hosts, message and privacy). */
export function RegistryFormDialog({
  open,
  onClose,
  registry,
  ownerId,
  defaultHosts,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  /** The registry to edit; null creates a new one. */
  registry: Registry | null;
  ownerId: string;
  defaultHosts: string;
  onSaved: (registry: Registry) => void;
}) {
  const { t } = useI18n();
  const formId = useId();
  const [values, setValues] = useState(() => inputFrom(registry, defaultHosts));
  const [errors, setErrors] = useState<RegistryErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [today] = useState(() => toDateInputValue(new Date()));
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setValues(inputFrom(registry, defaultHosts));
      setErrors({});
      setSubmitted(false);
    }
  }

  const validate = (next: RegistryInput) =>
    validateRegistry(next, { previousDate: registry?.eventDate });
  const set = <K extends keyof RegistryInput>(key: K, value: RegistryInput[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (submitted) setErrors(validate(next));
  };
  const fieldId = (key: keyof RegistryInput) => `${formId}-${key}`;
  const error = (key: keyof RegistryInput) => (errors[key] ? t(errors[key]!) : undefined);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const next = validate(values);
    setErrors(next);
    const first = FIELDS.find((key) => next[key]);
    if (first) {
      document.getElementById(fieldId(first))?.focus();
      return;
    }
    const store = useRegistryStore.getState();
    if (registry) {
      store.update(registry.id, values);
      toast.success(t("registry.form.saved"));
      onSaved({ ...registry, ...values });
    } else {
      const created = store.create(ownerId, values);
      toast.success(t("registry.form.created"), { description: t("registry.form.createdBody") });
      onSaved(created);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={registry ? t("registry.form.editTitle") : t("registry.form.createTitle")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {t("registry.form.save")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field
          id={fieldId("title")}
          label={t("registry.form.title")}
          hint={t("registry.form.titleHint")}
          error={error("title")}
          required
          className="sm:col-span-2"
        >
          <Input
            value={values.title}
            maxLength={REGISTRY_LIMITS.title + 10}
            onChange={(event) => set("title", event.target.value)}
          />
        </Field>
        <Field
          id={fieldId("hosts")}
          label={t("registry.form.hosts")}
          hint={t("registry.form.hostsHint")}
          error={error("hosts")}
          required
          className="sm:col-span-2"
        >
          <Input
            value={values.hosts}
            autoComplete="name"
            maxLength={REGISTRY_LIMITS.hosts + 10}
            onChange={(event) => set("hosts", event.target.value)}
          />
        </Field>
        <Field
          id={fieldId("eventType")}
          label={t("registry.form.event")}
          error={error("eventType")}
          required
        >
          <Select
            value={values.eventType}
            onValueChange={(value) => set("eventType", value)}
            options={REGISTRY_EVENTS.map((event) => ({
              value: event,
              label: t(`registry.event.${event}`),
            }))}
          />
        </Field>
        <Field
          id={fieldId("eventDate")}
          label={t("registry.form.date")}
          error={error("eventDate")}
          required
        >
          <Input
            type="date"
            value={values.eventDate}
            min={registry ? undefined : today}
            onChange={(event) => set("eventDate", event.target.value)}
          />
        </Field>
        <Field
          id={fieldId("city")}
          label={t("registry.form.city")}
          error={error("city")}
          className="sm:col-span-2"
        >
          <Input
            value={values.city}
            autoComplete="address-level2"
            maxLength={REGISTRY_LIMITS.city + 10}
            onChange={(event) => set("city", event.target.value)}
          />
        </Field>
        <Field
          id={fieldId("message")}
          label={t("registry.form.message")}
          hint={t("registry.form.messageHint", { count: REGISTRY_LIMITS.message })}
          error={error("message")}
          className="sm:col-span-2"
        >
          <Textarea
            rows={3}
            value={values.message}
            maxLength={REGISTRY_LIMITS.message + 50}
            onChange={(event) => set("message", event.target.value)}
          />
        </Field>
        <fieldset className="flex flex-col gap-2.5 sm:col-span-2">
          <legend className="mb-1.5 text-sm font-medium text-fg">
            {t("registry.form.privacy")}
          </legend>
          {REGISTRY_PRIVACY.map((privacy) => (
            <Radio
              key={privacy}
              name={`${formId}-privacy`}
              checked={values.privacy === privacy}
              onChange={() => set("privacy", privacy)}
              label={t(`registry.privacy.${privacy}`)}
              description={t(
                privacy === "public" ? "registry.form.publicHint" : "registry.form.privateHint"
              )}
            />
          ))}
        </fieldset>
      </form>
    </Dialog>
  );
}
