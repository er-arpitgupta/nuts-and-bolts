import { useId, useState } from "react";
import { Check, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Textarea, toast } from "@nb/ui";
import { approveOrder, rejectOrder, type Order } from "@/entities/order";
import { useCurrentUser } from "@/entities/user";

export type Decision = "approve" | "reject";

/** Approve (optional comment) or reject (reason required) a pending order. */
export function DecisionDialog({
  open,
  order,
  decision,
  onClose,
  onDone,
}: {
  open: boolean;
  order: Order | null;
  decision: Decision;
  onClose: () => void;
  onDone?: (order: Order) => void;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const formId = useId();
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setComment("");
      setSubmitted(false);
    }
  }

  const approving = decision === "approve";
  const reasonMissing = !approving && !comment.trim();
  const error = submitted && reasonMissing ? t("approvals.errors.reasonRequired") : undefined;

  const submit = async () => {
    if (!order || !user) return;
    setSubmitted(true);
    if (reasonMissing) return;
    setBusy(true);
    const result = approving
      ? await approveOrder(user, order.id, comment)
      : await rejectOrder(user, order.id, comment);
    setBusy(false);
    if (!result.ok) {
      toast.error(t(result.error));
      return;
    }
    toast.success(
      t(approving ? "approvals.approved" : "approvals.rejected", { number: order.number })
    );
    onClose();
    onDone?.(result.order);
  };

  const values = { number: order?.number ?? "", buyer: order?.buyerName ?? "" };
  return (
    <Dialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      size="sm"
      title={t(approving ? "approvals.approveTitle" : "approvals.rejectTitle", values)}
      description={t(approving ? "approvals.approveBody" : "approvals.rejectBody", values)}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant={approving ? "primary" : "danger"}
            loading={busy}
            icon={approving ? <Check /> : <X />}
          >
            {t(approving ? "approvals.approve" : "approvals.reject")}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field
          label={t(approving ? "approvals.comment" : "approvals.reason")}
          hint={t(approving ? "approvals.commentHint" : "approvals.reasonHint")}
          required={!approving}
          error={error}
        >
          <Textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={3}
            maxLength={500}
          />
        </Field>
      </form>
    </Dialog>
  );
}
