import { useId, useState } from "react";
import { X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Textarea, toast } from "@nb/ui";
import { rejectApplication, type TradeApplication } from "@/entities/application";
import { useCurrentUser } from "@/entities/user";

const REASON_MAX = 500;

/** Reject an application; the reason (required) is shown to the applicant on the status page. */
export function RejectApplicationDialog({
  open,
  application,
  onClose,
}: {
  open: boolean;
  application: TradeApplication;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const actor = useCurrentUser();
  const formId = useId();
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(false);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setReason("");
      setSubmitted(false);
    }
  }

  const missing = !reason.trim();
  const values = { company: application.company.legalName };

  const submit = async () => {
    setSubmitted(true);
    if (!actor || missing) return;
    setBusy(true);
    const result = await rejectApplication(actor, application.id, reason);
    setBusy(false);
    if (!result.ok) {
      toast.error(t(result.error));
      return;
    }
    toast.success(t("apply.admin.rejected", values));
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      size="sm"
      title={t("apply.admin.rejectTitle", values)}
      description={t("apply.admin.rejectBody")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="danger"
            loading={busy}
            icon={<X aria-hidden="true" />}
          >
            {t("approvals.reject")}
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
          label={t("approvals.reason")}
          hint={t("apply.admin.reasonHint")}
          required
          error={submitted && missing ? t("apply.admin.errors.reasonRequired") : undefined}
        >
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={4}
            maxLength={REASON_MAX}
          />
        </Field>
      </form>
    </Dialog>
  );
}
