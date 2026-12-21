import { useState } from "react";
import { Link } from "react-router";
import { Ban, Check, FileText, MoreHorizontal, Printer, RotateCcw, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, MenuItem, Popover, buttonVariants } from "@nb/ui";
import { canApproveOrder, canCancelOrder, type Order } from "@/entities/order";
import { useCurrentUser } from "@/entities/user";
import { useBuyAgain } from "../model/useBuyAgain";
import { CancelOrderDialog } from "./CancelOrderDialog";
import { DecisionDialog, type Decision } from "./DecisionDialog";

/** Header actions of the order page: approve/reject, buy again, invoice, print and cancel. */
export function OrderActions({ order }: { order: Order }) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const buyAgain = useBuyAgain();
  const [decision, setDecision] = useState<Decision>("approve");
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const canDecide = canApproveOrder(order, user);
  const canCancel = canCancelOrder(order, user);

  const decide = (next: Decision) => {
    setDecision(next);
    setDecisionOpen(true);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {canDecide && (
        <>
          <Button icon={<Check />} onClick={() => decide("approve")}>
            {t("orders.actions.approve")}
          </Button>
          <Button variant="secondary" icon={<X />} onClick={() => decide("reject")}>
            {t("orders.actions.reject")}
          </Button>
        </>
      )}
      <Button
        variant={canDecide ? "secondary" : "primary"}
        icon={<RotateCcw />}
        onClick={() => buyAgain(order)}
      >
        {t("orders.actions.buyAgain")}
      </Button>
      {order.invoiceId && (
        <Link
          to={`/account/invoices/${order.invoiceId}`}
          className={buttonVariants({ variant: "secondary" })}
        >
          <FileText aria-hidden="true" />
          {t("orders.actions.viewInvoice")}
        </Link>
      )}
      <Popover
        role="menu"
        label={t("common.moreActions")}
        trigger={(props) => (
          <Button variant="secondary" size="icon" aria-label={t("common.moreActions")} {...props}>
            <MoreHorizontal />
          </Button>
        )}
      >
        {(close) => (
          <>
            <MenuItem
              icon={<Printer />}
              onSelect={() => {
                close();
                window.print();
              }}
            >
              {t("orders.actions.print")}
            </MenuItem>
            {canCancel && (
              <MenuItem
                danger
                icon={<Ban />}
                onSelect={() => {
                  close();
                  setCancelOpen(true);
                }}
              >
                {t("orders.actions.cancel")}
              </MenuItem>
            )}
          </>
        )}
      </Popover>

      <DecisionDialog
        open={decisionOpen}
        order={order}
        decision={decision}
        onClose={() => setDecisionOpen(false)}
      />
      <CancelOrderDialog open={cancelOpen} order={order} onClose={() => setCancelOpen(false)} />
    </div>
  );
}
