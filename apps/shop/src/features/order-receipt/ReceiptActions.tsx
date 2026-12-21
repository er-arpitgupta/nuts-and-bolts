import { useEffect } from "react";
import { Download, Printer } from "lucide-react";
import { APP_NAME, SUPPORT_EMAIL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Button, toast, type ButtonProps } from "@nb/ui";
import type { Order } from "@/entities/order";

const loadReceipt = () => import("./receipt");

/** "Download receipt" (HTML file) and "Print" buttons; the receipt builder loads in the background. */
export function ReceiptActions({
  order,
  size = "md",
  className,
}: {
  order: Order;
  size?: ButtonProps["size"];
  className?: string;
}) {
  const i18n = useI18n();
  const { t } = i18n;

  useEffect(() => {
    void loadReceipt().catch(() => undefined);
  }, []);

  const run = async (action: "download" | "print") => {
    try {
      const receipt = await loadReceipt();
      const html = receipt.receiptHtml(order, i18n, {
        storeName: APP_NAME,
        supportEmail: SUPPORT_EMAIL,
      });
      if (action === "download") receipt.downloadReceipt(order, html);
      else receipt.printReceipt(html);
    } catch {
      toast.error(t("state.errorTitle"), { description: t("state.errorBody") });
    }
  };

  return (
    <div className={cn("flex flex-wrap gap-2 print:hidden", className)}>
      <Button
        variant="secondary"
        size={size}
        icon={<Download aria-hidden="true" />}
        onClick={() => void run("download")}
      >
        {t("orders.actions.receipt")}
      </Button>
      <Button
        variant="ghost"
        size={size}
        icon={<Printer aria-hidden="true" />}
        onClick={() => void run("print")}
      >
        {t("orders.actions.print")}
      </Button>
    </div>
  );
}
