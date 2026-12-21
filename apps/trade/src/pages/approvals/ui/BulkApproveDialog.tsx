import { useState } from "react";
import { CheckCheck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Textarea, toast } from "@nb/ui";
import { useCurrentUser } from "@/entities/user";
import { approveMany } from "../model/approvals";

/** Approve several selected orders at once, with one optional comment for all of them. */
export function BulkApproveDialog({
  open,
  orderIds,
  onClose,
  onDone,
}: {
  open: boolean;
  orderIds: string[];
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) setComment("");
  }

  const count = orderIds.length;
  const confirm = async () => {
    if (!user || !count) return;
    setBusy(true);
    const { approved, failed } = await approveMany(user, orderIds, comment);
    setBusy(false);
    if (approved) toast.success(t("approvals.bulk.done", { count: approved }));
    if (failed) toast.error(t("approvals.bulk.failed", { count: failed }));
    onClose();
    onDone();
  };

  return (
    <Dialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      size="sm"
      title={t("approvals.bulk.title", { count })}
      description={t("approvals.bulk.body")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button icon={<CheckCheck />} loading={busy} onClick={() => void confirm()}>
            {t("approvals.bulk.approve", { count })}
          </Button>
        </>
      }
    >
      <Field label={t("approvals.comment")} hint={t("approvals.commentHint")}>
        <Textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          rows={3}
          maxLength={500}
        />
      </Field>
    </Dialog>
  );
}
