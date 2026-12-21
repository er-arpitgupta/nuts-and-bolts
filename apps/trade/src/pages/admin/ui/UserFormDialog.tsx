import { useId, useState, type FormEvent } from "react";
import { DollarSign } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { Alert, Button, Checkbox, Dialog, Field, Input, Select } from "@nb/ui";
import {
  canGrantRole,
  createUser,
  isValidEmail,
  updateUserByAdmin,
  validateName,
  type Company,
  type Role,
  type User,
} from "@/entities/user";
import { GRANTABLE_ORDER, parseSpendingLimit } from "../model/users";

type FieldName = "name" | "email" | "role" | "jobTitle" | "orderLimit" | "companyId";
type Errors = Partial<Record<FieldName, MessageKey>>;
const ORDER: FieldName[] = ["name", "email", "role", "jobTitle", "orderLimit", "companyId"];

/**
 * Invite (create) or edit a user. Mount with a fresh `key` when opening; the dialog calls the
 * admin API itself and reports the result.
 */
export function UserFormDialog({
  open,
  onClose,
  actor,
  user,
  companies,
  onCreated,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  actor: User;
  /** The user being edited; null to invite a new one. */
  user: User | null;
  companies: readonly Company[];
  onCreated: (user: User, temporaryPassword: string) => void;
  onSaved: (user: User) => void;
}) {
  const { t } = useI18n();
  const prefix = useId();
  const formId = `${prefix}-form`;
  const editing = Boolean(user);
  const [values, setValues] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    role: (user?.role ?? "buyer") as Role,
    jobTitle: user?.jobTitle ?? "",
    orderLimit:
      user?.orderLimit === null || user?.orderLimit === undefined ? "" : String(user.orderLimit),
    noLimit: user ? user.orderLimit === null : false,
    companyId: user?.companyId ?? actor.companyId,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<MessageKey | null>(null);
  const [saving, setSaving] = useState(false);

  const roles = GRANTABLE_ORDER.filter((role) => canGrantRole(actor, role) || role === user?.role);
  const set =
    (key: "name" | "email" | "jobTitle" | "orderLimit" | "companyId") =>
    (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [key]: event.target.value }));
  const field = (key: FieldName) => ({
    id: `${prefix}-${key}`,
    error: errors[key] ? t(errors[key]) : undefined,
  });
  const focusFirst = (next: Errors) => {
    const first = ORDER.find((key) => next[key]);
    if (first) document.getElementById(`${prefix}-${first}`)?.focus();
    return Boolean(first);
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const next: Errors = {};
    const nameError = validateName(values.name);
    if (nameError) next.name = nameError;
    if (!editing) {
      if (!values.email.trim()) next.email = "validation.required";
      else if (!isValidEmail(values.email)) next.email = "validation.email";
    }
    const limit = parseSpendingLimit(values.orderLimit, values.noLimit);
    if ("error" in limit) next.orderLimit = limit.error;
    setErrors(next);
    if (focusFirst(next) || "error" in limit) return;

    if (user) {
      const patch = {
        name: values.name.trim(),
        role: values.role,
        jobTitle: values.jobTitle.trim(),
        orderLimit: limit.value,
      };
      const result = updateUserByAdmin(actor, user.id, patch);
      if (!result.ok) {
        setFormError(result.error ?? "admin.users.notAllowed");
        return;
      }
      onSaved({ ...user, ...patch });
      return;
    }

    setSaving(true);
    const result = await createUser(actor, {
      name: values.name,
      email: values.email,
      role: values.role,
      jobTitle: values.jobTitle,
      orderLimit: limit.value,
      companyId: actor.isSuperAdmin ? values.companyId : undefined,
    });
    setSaving(false);
    if (!result.ok) {
      setErrors(result.fieldErrors as Errors);
      focusFirst(result.fieldErrors as Errors);
      return;
    }
    onCreated(result.user, result.temporaryPassword);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={
        editing ? t("admin.users.editTitle", { name: user!.name }) : t("admin.users.inviteTitle")
      }
      description={editing ? undefined : t("admin.users.inviteDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {editing ? t("common.saveChanges") : t("admin.users.invite")}
          </Button>
        </>
      }
    >
      {formError && (
        <Alert tone="danger" className="mb-4">
          {t(formError)}
        </Alert>
      )}
      <form
        id={formId}
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        className="grid gap-4 sm:grid-cols-2"
      >
        <Field {...field("name")} label={t("admin.users.fields.name")} required>
          <Input autoComplete="off" value={values.name} onChange={set("name")} maxLength={80} />
        </Field>
        <Field
          {...field("email")}
          label={t("admin.users.fields.email")}
          required={!editing}
          hint={editing ? t("admin.users.fields.emailLocked") : undefined}
        >
          <Input
            type="email"
            autoComplete="off"
            value={values.email}
            onChange={set("email")}
            readOnly={editing}
          />
        </Field>
        <Field
          {...field("role")}
          label={t("admin.users.fields.role")}
          hint={t(`admin.users.roleHint.${values.role}`)}
          required
        >
          <Select
            value={values.role}
            onValueChange={(role) => setValues((current) => ({ ...current, role }))}
            options={roles.map((role) => ({
              value: role,
              label: t(`account.role.${role}`),
              disabled: !canGrantRole(actor, role) && role !== user?.role,
            }))}
          />
        </Field>
        <Field {...field("jobTitle")} label={t("admin.users.fields.jobTitle")}>
          <Input value={values.jobTitle} onChange={set("jobTitle")} maxLength={80} />
        </Field>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Field
            {...field("orderLimit")}
            label={t("admin.users.fields.limit")}
            hint={t("admin.users.fields.limitHint")}
            required={!values.noLimit}
          >
            <Input
              inputMode="decimal"
              value={values.noLimit ? "" : values.orderLimit}
              onChange={set("orderLimit")}
              disabled={values.noLimit}
              placeholder={values.noLimit ? t("admin.users.noLimit") : "2500"}
              startAdornment={<DollarSign aria-hidden="true" />}
            />
          </Field>
          <Checkbox
            checked={values.noLimit}
            onChange={(event) => {
              setValues((current) => ({ ...current, noLimit: event.target.checked }));
              if (event.target.checked) setErrors(({ orderLimit: _removed, ...rest }) => rest);
            }}
            label={t("admin.users.fields.noLimit")}
            description={t("admin.users.fields.noLimitHint")}
          />
        </div>
        {actor.isSuperAdmin && !editing && (
          <Field
            {...field("companyId")}
            label={t("admin.users.fields.company")}
            className="sm:col-span-2"
          >
            <Select
              value={values.companyId}
              onValueChange={(companyId) => setValues((current) => ({ ...current, companyId }))}
              options={companies.map((company) => ({ value: company.id, label: company.name }))}
            />
          </Field>
        )}
      </form>
    </Dialog>
  );
}
