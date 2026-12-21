import { useId, useState, type FormEvent } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input, Switch, Textarea } from "@nb/ui";
import { LIST_NAME_MAX } from "@/entities/list";
import { LIST_DESCRIPTION_MAX } from "../model/lists";

export interface ListFormValues {
  name: string;
  description: string;
  shared: boolean;
}

/**
 * Create / edit a requisition list. Mount with a fresh `key` when opening so the fields start from
 * `initial`; it stays mounted while closing for the exit animation.
 */
export function ListFormDialog({
  open,
  onClose,
  initial,
  companyName,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  /** Present when editing. */
  initial?: ListFormValues;
  companyName?: string;
  onSubmit: (values: ListFormValues) => void;
}) {
  const { t, formatNumber } = useI18n();
  const prefix = useId();
  const formId = `${prefix}-form`;
  const [values, setValues] = useState<ListFormValues>(
    initial ?? { name: "", description: "", shared: false }
  );
  const [nameError, setNameError] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const name = values.name.trim();
    if (!name) {
      setNameError(true);
      document.getElementById(`${prefix}-name`)?.focus();
      return;
    }
    onSubmit({ ...values, name, description: values.description.trim() });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initial ? t("lists.editTitle") : t("lists.createTitle")}
      description={initial ? undefined : t("lists.createDescription")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {initial ? t("common.saveChanges") : t("lists.create")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Field
          id={`${prefix}-name`}
          label={t("lists.fields.name")}
          hint={t("lists.fields.counter", {
            count: formatNumber(values.name.length),
            max: formatNumber(LIST_NAME_MAX),
          })}
          error={nameError ? t("validation.required") : undefined}
          required
        >
          <Input
            value={values.name}
            maxLength={LIST_NAME_MAX}
            placeholder={t("lists.fields.namePlaceholder")}
            onChange={(event) => {
              setValues((current) => ({ ...current, name: event.target.value }));
              if (event.target.value.trim()) setNameError(false);
            }}
            autoFocus
          />
        </Field>
        <Field
          label={t("lists.fields.description")}
          hint={t("lists.fields.counter", {
            count: formatNumber(values.description.length),
            max: formatNumber(LIST_DESCRIPTION_MAX),
          })}
        >
          <Textarea
            rows={3}
            value={values.description}
            maxLength={LIST_DESCRIPTION_MAX}
            placeholder={t("lists.fields.descriptionPlaceholder")}
            onChange={(event) =>
              setValues((current) => ({ ...current, description: event.target.value }))
            }
          />
        </Field>
        <Switch
          checked={values.shared}
          onCheckedChange={(shared) => setValues((current) => ({ ...current, shared }))}
          label={t("lists.fields.shared")}
          description={
            companyName
              ? t("lists.fields.sharedHint", { company: companyName })
              : t("lists.fields.sharedHintGeneric")
          }
          className="rounded-xl border border-border bg-surface-2/50 p-4"
        />
      </form>
    </Dialog>
  );
}
