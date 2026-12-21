import { useId, useState } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input, Switch, toast } from "@nb/ui";
import { updateCompanySettings, useCurrentUser, validateName, type Company } from "@/entities/user";

const TAX_ID_MAX = 40;

/** Company admins edit the company name, tax ID and whether a PO number is required at checkout. */
export function CompanyEditDialog({
  open,
  company,
  onClose,
}: {
  open: boolean;
  company: Company;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const formId = useId();
  const [name, setName] = useState(company.name);
  const [taxId, setTaxId] = useState(company.taxId);
  const [poRequired, setPoRequired] = useState(company.poRequired);
  const [submitted, setSubmitted] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setName(company.name);
      setTaxId(company.taxId);
      setPoRequired(company.poRequired);
      setSubmitted(false);
    }
  }

  const nameError = validateName(name);
  const taxError = taxId.trim().length > TAX_ID_MAX ? "validation.tooLong" : null;

  const save = () => {
    setSubmitted(true);
    if (!user || nameError || taxError) return;
    const result = updateCompanySettings(user, company.id, {
      name: name.trim(),
      taxId: taxId.trim(),
      poRequired,
    });
    if (!result.ok) {
      toast.error(t(result.error ?? "admin.users.notAllowed"));
      return;
    }
    toast.success(t("company.edit.saved"));
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("company.edit.title")}
      description={t("company.edit.description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {t("common.saveChanges")}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Field
          label={t("company.profile.name")}
          required
          error={submitted && nameError ? t(nameError) : undefined}
        >
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="organization"
          />
        </Field>
        <Field
          label={t("company.profile.taxId")}
          error={submitted && taxError ? t(taxError) : undefined}
        >
          <Input
            value={taxId}
            onChange={(event) => setTaxId(event.target.value)}
            className="font-mono"
            spellCheck={false}
          />
        </Field>
        <Switch
          checked={poRequired}
          onCheckedChange={setPoRequired}
          label={t("company.profile.poRequired")}
          description={t("company.edit.poHint")}
        />
      </form>
    </Dialog>
  );
}
