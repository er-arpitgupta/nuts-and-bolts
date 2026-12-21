import { useId, useState, type FormEvent } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input, Textarea, toast } from "@nb/ui";
import type { ReturnRequest } from "@/entities/order";
import {
  decideReturnRequest,
  refundProblem,
  refundReturn,
} from "@/entities/order/model/admin-returns";

/** Approve or decline a return request; declining needs a reason the customer will see. */
export function ReturnDecisionDialog({
  request,
  decision,
  onClose,
}: {
  request: ReturnRequest | null;
  decision: "approve" | "reject";
  onClose: () => void;
}) {
  const { t } = useI18n();
  const formId = useId();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [previous, setPrevious] = useState(request);
  if (request !== previous) {
    setPrevious(request);
    if (request) {
      setNote("");
      setError(null);
    }
  }
  const approve = decision === "approve";

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!request) return;
    if (!approve && !note.trim()) {
      setError(t("admin.returns.reasonRequired"));
      return;
    }
    if (!decideReturnRequest(request.id, approve, note)) return;
    toast.success(
      t(approve ? "admin.returns.approved" : "admin.returns.rejected", { number: request.number }),
      { description: request.customerId ? t("admin.notified") : undefined }
    );
    onClose();
  };

  return (
    <Dialog
      open={request !== null}
      onClose={onClose}
      size="sm"
      title={t(approve ? "admin.returns.approveTitle" : "admin.returns.rejectTitle", {
        number: request?.number ?? "",
      })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} variant={approve ? "primary" : "danger"}>
            {t(approve ? "admin.returns.approve" : "admin.returns.reject")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit}>
        <Field
          label={approve ? t("admin.returns.noteOptional") : t("admin.returns.reason")}
          hint={t("admin.returns.reasonHint")}
          error={error ?? undefined}
          required={!approve}
        >
          <Textarea
            rows={3}
            value={note}
            maxLength={500}
            onChange={(event) => {
              setNote(event.target.value);
              if (error && event.target.value.trim()) setError(null);
            }}
          />
        </Field>
      </form>
    </Dialog>
  );
}

/** Refunds a return; the amount defaults to the value of the returned items. */
export function RefundDialog({
  request,
  defaultAmount,
  maxAmount,
  onClose,
}: {
  request: ReturnRequest | null;
  defaultAmount: number;
  maxAmount: number;
  onClose: () => void;
}) {
  const { t, formatMoney } = useI18n();
  const formId = useId();
  const [amount, setAmount] = useState(String(defaultAmount));
  const [submitted, setSubmitted] = useState(false);
  const [previous, setPrevious] = useState(request);
  if (request !== previous) {
    setPrevious(request);
    if (request) {
      setAmount(defaultAmount.toFixed(2));
      setSubmitted(false);
    }
  }
  const value = Number(amount.replace(",", "."));
  const problem = submitted ? refundProblem(value, maxAmount) : null;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!request || refundProblem(value, maxAmount)) return;
    const label = formatMoney(value, { currency: "USD" });
    if (!refundReturn(request.id, value, label)) return;
    toast.success(t("admin.returns.refunded", { amount: label, number: request.number }), {
      description: request.customerId ? t("admin.notified") : undefined,
    });
    onClose();
  };

  return (
    <Dialog
      open={request !== null}
      onClose={onClose}
      size="sm"
      title={t("admin.returns.refundTitle", { number: request?.number ?? "" })}
      description={t("admin.returns.refundBody")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {t("admin.returns.refund")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit}>
        <Field
          label={t("admin.returns.refundAmount")}
          hint={t("admin.returns.refundMax", {
            amount: formatMoney(maxAmount, { currency: "USD" }),
          })}
          error={
            problem === "positive"
              ? t("validation.positive")
              : problem === "tooHigh"
                ? t("admin.returns.refundTooHigh", {
                    amount: formatMoney(maxAmount, { currency: "USD" }),
                  })
                : undefined
          }
          required
        >
          <Input
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="tabular-nums"
          />
        </Field>
      </form>
    </Dialog>
  );
}
