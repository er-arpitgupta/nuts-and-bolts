import { useId, useState, type FormEvent } from "react";
import { KeyRound, LogOut } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { Alert, Button, Card, CardHeader, Field, toast } from "@nb/ui";
import { changePassword, validatePassword, type User } from "@/entities/user";
import { PasswordInput, PasswordStrength } from "@nb/commerce/account/ui";
import { useSignOut } from "@/features/auth/useSignOut";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };
type Values = typeof EMPTY;
type Errors = Partial<Record<keyof Values, MessageKey>>;
const ORDER: Array<keyof Values> = ["currentPassword", "newPassword", "confirmPassword"];

/** Change password (accounts without one set a first password) and sign out of this device. */
export function SecurityCard({ user }: { user: User }) {
  const { t } = useI18n();
  const signOut = useSignOut();
  const prefix = useId();
  const noPassword = user.passwordHash === null;
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof Values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));
  const errorFor = (key: keyof Values) => (errors[key] ? t(errors[key]) : undefined);
  const focusFirst = (next: Errors) => {
    const first = ORDER.find((key) => next[key]);
    if (first) document.getElementById(`${prefix}-${first}`)?.focus();
    return Boolean(first);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!noPassword && !values.currentPassword) next.currentPassword = "validation.required";
    const policy = validatePassword(values.newPassword)[0];
    if (policy) next.newPassword = policy;
    if (values.newPassword !== values.confirmPassword)
      next.confirmPassword = "validation.passwordMatch";
    setErrors(next);
    if (focusFirst(next)) return;

    setSaving(true);
    const result = await changePassword(user.id, values);
    setSaving(false);
    if (!result.ok) {
      const fieldErrors = (result.fieldErrors ?? {}) as Errors & { form?: MessageKey };
      setErrors(fieldErrors);
      if (fieldErrors.form) toast.error(t(fieldErrors.form));
      focusFirst(fieldErrors);
      return;
    }
    setValues(EMPTY);
    toast.success(
      noPassword ? t("account.security.passwordSet") : t("account.security.passwordChanged")
    );
  };

  return (
    <Card>
      <CardHeader
        title={t("account.security.title")}
        description={t("account.security.description")}
      />
      <form
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="flex flex-col gap-4 p-5"
      >
        <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
          <KeyRound className="size-4 text-fg-subtle" aria-hidden="true" />
          {noPassword ? t("account.security.setPassword") : t("account.security.changePassword")}
        </h3>
        {noPassword && <Alert tone="info">{t("account.security.noPasswordHint")}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          {!noPassword && (
            <Field
              id={`${prefix}-currentPassword`}
              label={t("account.security.currentPassword")}
              error={errorFor("currentPassword")}
              required
              className="sm:col-span-2"
            >
              <PasswordInput
                autoComplete="current-password"
                value={values.currentPassword}
                onChange={set("currentPassword")}
              />
            </Field>
          )}
          <Field
            id={`${prefix}-newPassword`}
            label={t("account.security.newPassword")}
            error={errorFor("newPassword")}
            required
          >
            <PasswordInput
              autoComplete="new-password"
              value={values.newPassword}
              onChange={set("newPassword")}
            />
          </Field>
          <Field
            id={`${prefix}-confirmPassword`}
            label={t("account.security.confirmPassword")}
            error={errorFor("confirmPassword")}
            required
          >
            <PasswordInput
              autoComplete="new-password"
              value={values.confirmPassword}
              onChange={set("confirmPassword")}
            />
          </Field>
          <PasswordStrength password={values.newPassword} className="sm:col-span-2" />
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            {noPassword ? t("account.security.setPassword") : t("account.security.updatePassword")}
          </Button>
        </div>
      </form>
      <div className="flex flex-col gap-3 border-t border-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-fg">{t("account.security.signOutTitle")}</h3>
          <p className="mt-0.5 text-sm text-fg-muted">{t("account.security.signOutDescription")}</p>
        </div>
        <Button
          variant="secondary"
          onClick={signOut}
          icon={<LogOut className="flip-rtl" aria-hidden="true" />}
        >
          {t("account.security.signOut")}
        </Button>
      </div>
    </Card>
  );
}
