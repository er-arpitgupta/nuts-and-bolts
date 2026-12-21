import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { CheckCircle2, Hourglass, RotateCcw, ShoppingCart, XCircle } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, ConfirmDialog, Dialog, Field, Textarea, buttonVariants, toast } from "@nb/ui";
import {
  acceptQuote,
  cancelQuote,
  declineQuote,
  type Quote,
  type QuoteStatus,
} from "@/entities/quote";
import type { User } from "@/entities/user";

/** The buyer's next step: accept/decline a priced quote, cancel a pending request, or request again. */
export function QuoteBuyerActions({
  quote,
  status,
  user,
}: {
  quote: Quote;
  status: QuoteStatus;
  user: User;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"accept" | "decline" | "cancel" | null>(null);
  const [dialog, setDialog] = useState<"decline" | "cancel" | null>(null);
  const [reason, setReason] = useState("");

  const run = async (action: "accept" | "decline" | "cancel") => {
    setBusy(action);
    const result =
      action === "accept"
        ? await acceptQuote(user, quote.id)
        : action === "decline"
          ? await declineQuote(user, quote.id, reason)
          : await cancelQuote(user, quote.id);
    setBusy(null);
    setDialog(null);
    if (!result.ok) {
      toast.error(t(result.error));
      return;
    }
    if (action === "accept")
      toast.success(t("quotes.actions.accepted"), {
        action: { label: t("cart.viewCart"), onClick: () => void navigate("/cart") },
      });
    else
      toast.success(
        action === "decline" ? t("quotes.actions.declined") : t("quotes.actions.cancelled")
      );
  };

  const again = `/account/quotes/new?items=${quote.lines.map((line) => `${line.productId}:${line.quantity}`).join(",")}`;

  if (status === "quoted") {
    return (
      <section className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-primary-soft/40 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-semibold text-fg">{t("quotes.actions.readyTitle")}</h2>
            <p className="mt-0.5 text-sm text-fg-muted">{t("quotes.actions.readyBody")}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Button variant="secondary" onClick={() => setDialog("decline")} disabled={busy !== null}>
            {t("quotes.actions.decline")}
          </Button>
          <Button
            onClick={() => void run("accept")}
            loading={busy === "accept"}
            icon={<ShoppingCart aria-hidden="true" />}
          >
            {t("quotes.actions.accept")}
          </Button>
        </div>
        <Dialog
          open={dialog === "decline"}
          onClose={() => setDialog(null)}
          title={t("quotes.actions.declineTitle")}
          size="sm"
          footer={
            <>
              <Button variant="secondary" onClick={() => setDialog(null)} disabled={busy !== null}>
                {t("common.cancel")}
              </Button>
              <Button
                variant="danger"
                onClick={() => void run("decline")}
                loading={busy === "decline"}
              >
                {t("quotes.actions.decline")}
              </Button>
            </>
          }
        >
          <Field
            label={t("quotes.actions.declineReason")}
            hint={t("quotes.actions.declineReasonHint")}
          >
            <Textarea
              value={reason}
              rows={3}
              maxLength={500}
              onChange={(event) => setReason(event.target.value)}
              autoFocus
            />
          </Field>
        </Dialog>
      </section>
    );
  }

  if (status === "requested") {
    return (
      <section className="flex flex-col gap-4 rounded-2xl border border-warning/30 bg-warning-soft/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="flex items-start gap-3 text-sm text-fg">
          <Hourglass className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          {t("quotes.detail.awaiting")}
        </p>
        <Button
          variant="secondary"
          className="shrink-0"
          onClick={() => setDialog("cancel")}
          icon={<XCircle aria-hidden="true" />}
        >
          {t("quotes.actions.cancel")}
        </Button>
        <ConfirmDialog
          open={dialog === "cancel"}
          onClose={() => setDialog(null)}
          onConfirm={() => void run("cancel")}
          loading={busy === "cancel"}
          title={t("quotes.actions.cancelTitle")}
          description={t("quotes.actions.cancelBody")}
          confirmLabel={t("quotes.actions.cancel")}
        />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-2/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <p className="text-sm text-fg-muted">
        {status === "accepted" ? t("quotes.detail.acceptedNote") : t("quotes.detail.closedNote")}
      </p>
      {status === "accepted" ? (
        <Link
          to="/cart"
          className={buttonVariants({ variant: "secondary", className: "shrink-0" })}
        >
          <ShoppingCart aria-hidden="true" />
          {t("cart.viewCart")}
        </Link>
      ) : (
        <Link
          to={again}
          className={buttonVariants({ variant: "secondary", className: "shrink-0" })}
        >
          <RotateCcw aria-hidden="true" />
          {t("quotes.actions.requestAgain")}
        </Link>
      )}
    </section>
  );
}
