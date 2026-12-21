import { Share2 } from "lucide-react";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { Button, toast } from "@nb/ui";
import { track } from "@/entities/analytics";

/**
 * Shares a page with the device's share sheet (Web Share API) or, where there is none, copies the
 * link to the clipboard. Successful shares are tracked as "share".
 */
export function ShareButton({
  path,
  title,
  text,
  productId,
  className,
  iconOnly = false,
}: {
  /** Path of the shared page, e.g. "/product/12/slug". */
  path: string;
  title: string;
  text?: string;
  productId?: number;
  className?: string;
  iconOnly?: boolean;
}) {
  const { t } = useI18n();
  const url = `${SITE_URL || window.location.origin}${path}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("common.copied"), { description: url });
      track("share", { method: "copy_link", productId: productId ?? null });
    } catch {
      toast.error(t("product.share.failed"));
    }
  };

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        track("share", { method: "native", productId: productId ?? null });
      } catch (error) {
        // The shopper closed the share sheet: nothing to do.
        if ((error as DOMException | undefined)?.name !== "AbortError") await copyLink();
      }
      return;
    }
    await copyLink();
  };

  return (
    <Button
      variant="ghost"
      size={iconOnly ? "icon" : "md"}
      className={cn(!iconOnly && "text-fg-muted", className)}
      onClick={() => void share()}
      aria-label={t("product.share.named", { name: title })}
      title={iconOnly ? t("common.share") : undefined}
      icon={<Share2 aria-hidden="true" />}
    >
      {!iconOnly && t("common.share")}
    </Button>
  );
}
