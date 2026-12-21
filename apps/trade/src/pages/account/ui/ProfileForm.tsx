import { useId, useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { Button, Card, CardFooter, CardHeader, Field, Input, toast } from "@nb/ui";
import { isValidPhone, updateProfile, UserAvatar, validateName, type User } from "@/entities/user";

type Draft = Pick<User, "name" | "jobTitle" | "phone">;
type Errors = Partial<Record<keyof Draft, MessageKey>>;

/** Name, job title and phone; the sign-in e-mail is read-only. Remount with `key={user.id}`. */
export function ProfileForm({ user }: { user: User }) {
  const { t } = useI18n();
  const prefix = useId();
  const initial: Draft = { name: user.name, jobTitle: user.jobTitle, phone: user.phone };
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const dirty = (Object.keys(initial) as Array<keyof Draft>).some(
    (key) => draft[key] !== initial[key]
  );

  const set = (key: keyof Draft) => (event: { target: { value: string } }) =>
    setDraft((current) => ({ ...current, [key]: event.target.value }));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    const nameError = validateName(draft.name);
    if (nameError) next.name = nameError;
    if (!isValidPhone(draft.phone)) next.phone = "validation.phone";
    setErrors(next);
    const first = (["name", "phone"] as const).find((key) => next[key]);
    if (first) {
      document.getElementById(`${prefix}-${first}`)?.focus();
      return;
    }
    const result = updateProfile(user.id, {
      name: draft.name,
      jobTitle: draft.jobTitle.trim(),
      phone: draft.phone.trim(),
    });
    if (!result.ok) {
      setErrors((result.fieldErrors ?? {}) as Errors);
      return;
    }
    setDraft({
      name: draft.name.trim(),
      jobTitle: draft.jobTitle.trim(),
      phone: draft.phone.trim(),
    });
    toast.success(t("account.profile.saved"));
  };

  return (
    <Card>
      <CardHeader
        title={t("account.profile.personalTitle")}
        description={t("account.profile.personalDescription")}
      />
      <form noValidate onSubmit={onSubmit}>
        <div className="flex items-center gap-4 px-5 pt-5">
          <UserAvatar user={{ name: draft.name || user.name }} size="lg" />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-fg">{draft.name || user.name}</p>
            <p className="truncate text-sm text-fg-muted">
              {draft.jobTitle || t("account.profile.noJobTitle")}
            </p>
          </div>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field
            id={`${prefix}-name`}
            label={t("account.profile.name")}
            error={errors.name && t(errors.name)}
            required
            className="sm:col-span-2"
          >
            <Input autoComplete="name" value={draft.name} onChange={set("name")} maxLength={80} />
          </Field>
          <Field label={t("account.profile.jobTitle")}>
            <Input
              autoComplete="organization-title"
              value={draft.jobTitle}
              onChange={set("jobTitle")}
              maxLength={80}
            />
          </Field>
          <Field
            id={`${prefix}-phone`}
            label={t("account.profile.phone")}
            error={errors.phone && t(errors.phone)}
            hint={t("account.profile.phoneHint")}
          >
            <Input
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              value={draft.phone}
              onChange={set("phone")}
              maxLength={24}
            />
          </Field>
          <Field
            label={t("account.profile.email")}
            hint={t("account.profile.emailHint")}
            className="sm:col-span-2"
          >
            <Input
              type="email"
              value={user.email}
              readOnly
              startAdornment={<Mail aria-hidden="true" />}
            />
          </Field>
        </div>
        <CardFooter className="justify-end">
          {dirty && (
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(initial);
                setErrors({});
              }}
            >
              {t("common.reset")}
            </Button>
          )}
          <Button type="submit" disabled={!dirty}>
            {t("common.saveChanges")}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
