import { useId, useState, type FormEvent } from "react";
import { KeyRound, LogOut, MonitorSmartphone, UserRound } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { PasswordInput, PasswordStrength } from "@nb/commerce/account/ui";
import { Button, Card, CardBody, CardHeader, Field, Input, PageHeader, toast } from "@nb/ui";
import { useCurrentCustomer, type Customer } from "@/entities/customer";
import {
  changePassword,
  signOutOtherDevices,
  updateProfile,
  type ProfileErrors,
  type ProfileInput,
} from "@/entities/customer/api/auth";

function DetailsCard({ customer }: { customer: Customer }) {
  const { t } = useI18n();
  const prefix = useId();
  const [values, setValues] = useState<ProfileInput>({
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    birthDate: customer.birthDate ?? "",
  });
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [busy, setBusy] = useState(false);
  const set = (key: keyof ProfileInput) => (value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors(({ [key]: _removed, ...rest }) => rest);
  };
  const id = (key: keyof ProfileInput) => `${prefix}-${key}`;
  const error = (key: keyof ProfileInput) => (errors[key] ? t(errors[key]!) : undefined);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const result = await updateProfile(customer.id, values);
    setBusy(false);
    if (!result.ok) {
      setErrors(result.errors);
      const first = (["name", "email", "phone", "birthDate"] as const).find(
        (key) => result.errors[key]
      );
      if (first) document.getElementById(id(first))?.focus();
      return;
    }
    toast.success(t("account.profile.saved"));
  };

  return (
    <Card>
      <CardHeader title={t("account.profile.details")} />
      <CardBody>
        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field id={id("name")} label={t("auth.register.name")} error={error("name")} required>
            <Input
              autoComplete="name"
              value={values.name}
              maxLength={80}
              onChange={(event) => set("name")(event.target.value)}
            />
          </Field>
          <Field id={id("email")} label={t("common.email")} error={error("email")} required>
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={values.email}
              maxLength={120}
              onChange={(event) => set("email")(event.target.value)}
            />
          </Field>
          <Field id={id("phone")} label={t("auth.register.phone")} error={error("phone")}>
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={values.phone}
              maxLength={24}
              onChange={(event) => set("phone")(event.target.value)}
            />
          </Field>
          <Field
            id={id("birthDate")}
            label={t("auth.register.birthDate")}
            hint={t("account.profile.birthDateHint")}
            error={error("birthDate")}
          >
            <Input
              type="date"
              autoComplete="bday"
              value={values.birthDate}
              onChange={(event) => set("birthDate")(event.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" loading={busy}>
              {t("common.saveChanges")}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

function PasswordCard({ customer }: { customer: Customer }) {
  const { t } = useI18n();
  const prefix = useId();
  const hasPassword = Boolean(customer.passwordHash);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Partial<Record<"current" | "next" | "confirm", MessageKey>>>(
    {}
  );
  const [busy, setBusy] = useState(false);
  const id = (key: string) => `${prefix}-${key}`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found: typeof errors = {};
    if (hasPassword && !current) found.current = "validation.required";
    if (!next) found.next = "validation.required";
    if (next && confirm !== next) found.confirm = "validation.passwordMatch";
    if (Object.keys(found).length) {
      setErrors(found);
      document
        .getElementById(id((["current", "next", "confirm"] as const).find((key) => found[key])!))
        ?.focus();
      return;
    }
    setBusy(true);
    const result = await changePassword(customer.id, { current, next });
    setBusy(false);
    if (!result.ok) {
      setErrors({ [result.field]: result.error });
      document.getElementById(id(result.field))?.focus();
      return;
    }
    setErrors({});
    setCurrent("");
    setNext("");
    setConfirm("");
    toast.success(t("account.profile.passwordChanged"));
  };

  return (
    <Card>
      <CardHeader
        title={t("account.profile.password")}
        description={
          hasPassword ? t("account.profile.passwordBody") : t("account.profile.setPasswordBody")
        }
      />
      <CardBody>
        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          className="flex max-w-md flex-col gap-4"
        >
          <input type="email" autoComplete="username" value={customer.email} readOnly hidden />
          {hasPassword && (
            <Field
              id={id("current")}
              label={t("account.profile.currentPassword")}
              error={errors.current && t(errors.current)}
              required
            >
              <PasswordInput
                autoComplete="current-password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
              />
            </Field>
          )}
          <Field
            id={id("next")}
            label={t("account.profile.newPassword")}
            error={errors.next && t(errors.next)}
            required
          >
            <PasswordInput
              autoComplete="new-password"
              value={next}
              onChange={(event) => setNext(event.target.value)}
            />
          </Field>
          <PasswordStrength password={next} className="-mt-1" />
          <Field
            id={id("confirm")}
            label={t("account.profile.confirmPassword")}
            error={errors.confirm && t(errors.confirm)}
            required
          >
            <PasswordInput
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
          </Field>
          <Button
            type="submit"
            loading={busy}
            icon={<KeyRound aria-hidden="true" />}
            className="self-start"
          >
            {hasPassword ? t("account.profile.changePassword") : t("account.profile.setPassword")}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

export default function ProfilePage() {
  const { t, formatDate, formatDateTime } = useI18n();
  usePageMeta({ title: t("account.profile.title"), noIndex: true });
  const customer = useCurrentCustomer()!;
  const [busy, setBusy] = useState(false);

  const signOutOthers = async () => {
    setBusy(true);
    await signOutOtherDevices();
    setBusy(false);
    toast.success(t("account.profile.signedOutOthers"));
  };

  return (
    <>
      <PageHeader
        title={t("account.profile.title")}
        description={t("account.profile.description")}
      />
      <div className="flex flex-col gap-6">
        <Card className="flex flex-wrap items-center gap-4 p-5">
          <span
            className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg"
            aria-hidden="true"
          >
            <UserRound className="size-5" />
          </span>
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium text-fg">
              {t("account.profile.signInMethod", {
                method: t(`account.profile.provider.${customer.authProvider}`),
              })}
            </p>
            <p className="text-fg-muted">
              {t("account.profile.memberSince", { date: formatDate(customer.createdAt, "long") })}
              {customer.lastLoginAt && (
                <>
                  {" "}
                  · {t("account.profile.lastLogin", { date: formatDateTime(customer.lastLoginAt) })}
                </>
              )}
            </p>
          </div>
        </Card>
        <DetailsCard key={customer.id} customer={customer} />
        <PasswordCard key={`${customer.id}-password`} customer={customer} />
        <Card>
          <CardHeader
            title={t("account.profile.devices")}
            description={t("account.profile.devicesBody")}
          />
          <CardBody className="flex items-center gap-3">
            <MonitorSmartphone className="size-5 text-fg-subtle" aria-hidden="true" />
            <Button
              variant="secondary"
              loading={busy}
              icon={<LogOut aria-hidden="true" />}
              onClick={() => void signOutOthers()}
            >
              {t("account.profile.signOutOthers")}
            </Button>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
