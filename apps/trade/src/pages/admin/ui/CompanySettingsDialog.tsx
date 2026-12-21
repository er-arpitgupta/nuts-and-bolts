import { useId, useState } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input, Select, Switch, toast } from "@nb/ui";
import {
  updateCompanySettings,
  useCurrentUser,
  type Company,
  type PaymentTerms,
} from "@/entities/user";

const TERMS: PaymentTerms[] = ["NET30", "NET60", "PREPAID"];
const MAX_CREDIT = 10_000_000;

/** Store operator: payment terms, credit limit, PO requirement and tax exemption of a customer company. */
export function CompanySettingsDialog({
  open,
  company,
  onClose,
}: {
  open: boolean;
  company: Company | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const formId = useId();
  const [terms, setTerms] = useState<PaymentTerms>("NET30");
  const [limit, setLimit] = useState("");
  const [poRequired, setPoRequired] = useState(false);
  const [taxExempt, setTaxExempt] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(false);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open && company) {
      setTerms(company.paymentTerms);
      setLimit(String(company.creditLimit));
      setPoRequired(company.poRequired);
      setTaxExempt(company.taxExempt);
      setSubmitted(false);
    }
  }

  const creditLimit = Number(limit);
  const limitInvalid =
    limit.trim() === "" ||
    !Number.isFinite(creditLimit) ||
    creditLimit < 0 ||
    creditLimit > MAX_CREDIT;

  const save = () => {
    setSubmitted(true);
    if (!user || !company || limitInvalid) return;
    const result = updateCompanySettings(user, company.id, {
      paymentTerms: terms,
      creditLimit: Math.round(creditLimit * 100) / 100,
      poRequired,
      taxExempt,
    });
    if (!result.ok) {
      toast.error(t(result.error ?? "admin.users.notAllowed"));
      return;
    }
    toast.success(t("company.admin.saved", { name: company.name }));
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("company.admin.editTitle", { name: company?.name ?? "" })}
      description={t("company.admin.editDescription")}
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("company.profile.terms")} hint={t("company.admin.termsHint")}>
            <Select
              value={terms}
              onValueChange={setTerms}
              options={TERMS.map((code) => ({ value: code, label: t(`invoices.terms.${code}`) }))}
            />
          </Field>
          <Field
            label={t("company.admin.creditLimit")}
            hint={t("company.admin.creditHint")}
            required
            error={submitted && limitInvalid ? t("validation.number") : undefined}
          >
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              max={MAX_CREDIT}
              step={500}
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
              className="tabular-nums"
            />
          </Field>
        </div>
        <Switch
          checked={poRequired}
          onCheckedChange={setPoRequired}
          label={t("company.profile.poRequired")}
          description={t("company.edit.poHint")}
        />
        <Switch
          checked={taxExempt}
          onCheckedChange={setTaxExempt}
          label={t("company.profile.taxExempt")}
        />
      </form>
    </Dialog>
  );
}
