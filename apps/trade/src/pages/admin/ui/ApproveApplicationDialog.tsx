import { useId, useState } from "react";
import { Check } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Button, Dialog, Field, Input, Select } from "@nb/ui";
import {
  ACCOUNT_MANAGERS,
  MAX_CREDIT_LIMIT,
  REQUESTED_TERMS,
  approveApplication,
  creditLimitError,
  suggestedCreditLimit,
  type ApprovalResult,
  type TradeApplication,
} from "@/entities/application";
import { useCurrentUser, type PaymentTerms } from "@/entities/user";

/**
 * Approve an application: the operator confirms the payment terms, credit line and account manager,
 * and the account opens (company + first administrator with a temporary password).
 */
export function ApproveApplicationDialog({
  open,
  application,
  onClose,
  onApproved,
}: {
  open: boolean;
  application: TradeApplication;
  onClose: () => void;
  onApproved: (result: Extract<ApprovalResult, { ok: true }>) => void;
}) {
  const { t } = useI18n();
  const actor = useCurrentUser();
  const formId = useId();
  const [terms, setTerms] = useState<PaymentTerms>(application.requestedTerms);
  const [limit, setLimit] = useState("");
  const [managerEmail, setManagerEmail] = useState(ACCOUNT_MANAGERS[0]!.email);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(false);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setTerms(application.requestedTerms);
      setLimit(
        String(suggestedCreditLimit(application.requestedTerms, application.company.monthlySpend))
      );
      setManagerEmail(ACCOUNT_MANAGERS[0]!.email);
      setSubmitted(false);
      setError(null);
    }
  }

  const prepaid = terms === "PREPAID";
  const creditLimit = prepaid ? 0 : Number(limit.trim() === "" ? Number.NaN : limit);
  const limitError = creditLimitError(terms, creditLimit);

  const changeTerms = (next: PaymentTerms) => {
    setTerms(next);
    if (next !== "PREPAID" && Number(limit) <= 0)
      setLimit(String(suggestedCreditLimit(next, application.company.monthlySpend)));
  };

  const submit = async () => {
    setSubmitted(true);
    if (!actor || limitError) return;
    const manager = ACCOUNT_MANAGERS.find((item) => item.email === managerEmail)!;
    setBusy(true);
    const result = await approveApplication(actor, application.id, {
      paymentTerms: terms,
      creditLimit,
      accountManager: manager,
    });
    setBusy(false);
    if (!result.ok) {
      setError(t(result.error));
      return;
    }
    onApproved(result);
  };

  const values = { company: application.company.legalName, name: application.contact.name };
  return (
    <Dialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      title={t("apply.admin.approveTitle", values)}
      description={t("apply.admin.approveBody", values)}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} loading={busy} icon={<Check aria-hidden="true" />}>
            {t("apply.admin.approveSubmit")}
          </Button>
        </>
      }
    >
      {error && (
        <Alert tone="danger" className="mb-4">
          {error}
        </Alert>
      )}
      <form
        id={formId}
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field
          label={t("company.profile.terms")}
          hint={t("apply.admin.requested", {
            terms: t(`invoices.terms.${application.requestedTerms}`),
          })}
        >
          <Select
            value={terms}
            onValueChange={changeTerms}
            options={REQUESTED_TERMS.map((code) => ({
              value: code,
              label: t(`invoices.terms.${code}`),
            }))}
          />
        </Field>
        <Field
          label={t("company.admin.creditLimit")}
          hint={prepaid ? t("company.admin.termsHint") : t("apply.admin.creditHint")}
          required={!prepaid}
          error={submitted && limitError ? t(limitError) : undefined}
        >
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            max={MAX_CREDIT_LIMIT}
            step={500}
            value={prepaid ? "0" : limit}
            disabled={prepaid}
            onChange={(event) => setLimit(event.target.value)}
            className="tabular-nums"
          />
        </Field>
        <Field label={t("apply.admin.manager")} className="sm:col-span-2">
          <Select
            value={managerEmail}
            onValueChange={setManagerEmail}
            options={ACCOUNT_MANAGERS.map((manager) => ({
              value: manager.email,
              label: manager.name,
            }))}
          />
        </Field>
      </form>
    </Dialog>
  );
}
