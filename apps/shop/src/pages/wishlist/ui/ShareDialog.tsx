import { useState } from "react";
import { Link } from "react-router";
import { Copy, Share2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, toast } from "@nb/ui";
import { track } from "@/entities/analytics";

/** Link to a read-only copy of the wishlist, with copy and native share. */
export function ShareDialog({
  open,
  onClose,
  path,
}: {
  open: boolean;
  onClose: () => void;
  path: string;
}) {
  const { t } = useI18n();
  const [url] = useState(() => `${window.location.origin}${path}`);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("wishlist.copied"));
      track("share", { method: "copy", content_type: "wishlist" });
    } catch {
      toast.error(t("orders.tracking.copyFailed"));
    }
  };
  const share = async () => {
    try {
      await navigator.share({ title: t("wishlist.shareText"), url });
      track("share", { method: "native", content_type: "wishlist" });
    } catch {
      /* cancelled */
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("wishlist.shareTitle")}
      description={t("wishlist.shareBody")}
      footer={<Button onClick={onClose}>{t("common.done")}</Button>}
    >
      <div className="flex flex-col gap-3">
        <label htmlFor="wishlist-share-link" className="text-sm font-medium text-fg">
          {t("wishlist.shareLink")}
        </label>
        <input
          id="wishlist-share-link"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="h-10 w-full rounded-lg border border-border bg-surface-2 px-3 font-mono text-xs text-fg"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            icon={<Copy aria-hidden="true" />}
            onClick={() => void copy()}
          >
            {t("wishlist.copy")}
          </Button>
          {canShare && (
            <Button
              variant="ghost"
              icon={<Share2 aria-hidden="true" />}
              onClick={() => void share()}
            >
              {t("wishlist.shareNative")}
            </Button>
          )}
          <Link
            to={path}
            className="ms-auto self-center text-sm font-medium text-primary hover:underline"
          >
            {t("common.view")}
          </Link>
        </div>
      </div>
    </Dialog>
  );
}
