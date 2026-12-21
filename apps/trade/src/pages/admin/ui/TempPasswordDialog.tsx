import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Button, Dialog, toast } from "@nb/ui";
import type { User } from "@/entities/user";

/** Shows a generated temporary password once, with a copy button. */
export function TempPasswordDialog({
  open,
  onClose,
  user,
  password,
  reason,
}: {
  open: boolean;
  onClose: () => void;
  user: Pick<User, "name" | "email"> | null;
  password: string;
  reason: "created" | "reset";
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      toast.success(t("common.copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("admin.users.copyFailed"));
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={reason === "created" ? t("admin.users.createdTitle") : t("admin.users.resetDoneTitle")}
      description={
        user ? t("admin.users.tempFor", { name: user.name, email: user.email }) : undefined
      }
      footer={<Button onClick={onClose}>{t("common.done")}</Button>}
    >
      <div className="flex flex-col gap-4">
        <div>
          <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-fg">
            <KeyRound className="size-4 text-fg-subtle" aria-hidden="true" />
            {t("admin.users.tempPassword")}
          </p>
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 p-2 ps-4">
            <code
              className="min-w-0 flex-1 font-mono text-lg font-semibold tracking-wider break-all text-fg select-all"
              dir="ltr"
            >
              {password}
            </code>
            <Button
              variant={copied ? "soft" : "secondary"}
              size="sm"
              onClick={() => void copy()}
              icon={copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            >
              {copied ? t("admin.users.copied") : t("common.copy")}
            </Button>
          </div>
        </div>
        <Alert tone="warning">{t("admin.users.tempHint")}</Alert>
      </div>
    </Dialog>
  );
}
