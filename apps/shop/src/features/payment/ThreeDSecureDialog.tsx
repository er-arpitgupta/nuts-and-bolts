import { useId, useState, type FormEvent } from "react";
import { ShieldCheck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input } from "@nb/ui";
import { THREE_DS_DEMO_CODE } from "./payment-rules";

/**
 * Simulated 3-D Secure challenge (the card issuer's page in a real checkout). Mount with a new
 * `key` for every payment attempt so the code field starts empty.
 */
export function ThreeDSecureDialog({
  open,
  amount,
  onApprove,
  onCancel,
}: {
  open: boolean;
  amount: number;
  onApprove: () => void;
  onCancel: () => void;
}) {
  const { t, formatMoney } = useI18n();
  const formId = useId();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim() !== THREE_DS_DEMO_CODE) {
      setError(t("payments.threeDs.invalid"));
      return;
    }
    setChecking(true);
    window.setTimeout(onApprove, 700);
  };

  return (
    <Dialog
      open={open}
      onClose={() => !checking && onCancel()}
      title={t("payments.threeDs.title")}
      description={t("payments.threeDs.body", { amount: formatMoney(amount) })}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={checking}>
            {t("payments.threeDs.cancel")}
          </Button>
          <Button type="submit" form={formId} loading={checking}>
            {t("payments.threeDs.approve")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <p className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-xs font-medium text-fg-muted">
          <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden="true" />
          {t("payments.threeDs.secure")}
        </p>
        <Field
          label={t("payments.threeDs.code")}
          hint={t("payments.threeDs.demo", { code: THREE_DS_DEMO_CODE })}
          error={error ?? undefined}
          required
        >
          <Input
            value={code}
            onChange={(event) => {
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
              setError(null);
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            className="font-mono text-lg tracking-[0.4em]"
          />
        </Field>
      </form>
    </Dialog>
  );
}
