import { useEffect, useRef, useState } from "react";
import { Check, CheckCircle2, Copy } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, toast } from "@nb/ui";
import type { SentMessage } from "./ContactForm";

export function ContactSuccess({
  message,
  onReset,
}: {
  message: SentMessage;
  onReset: () => void;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.reference);
      setCopied(true);
      toast.success(t("common.copied"));
    } catch {
      /* The reference stays selectable. */
    }
  };

  return (
    <div
      role="status"
      className="flex animate-scale-in flex-col items-center gap-4 px-2 py-8 text-center sm:py-12"
    >
      <span
        className="grid size-16 place-items-center rounded-full bg-success-soft text-success"
        aria-hidden="true"
      >
        <CheckCircle2 className="size-8" />
      </span>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-semibold tracking-tight text-fg focus:outline-none"
      >
        {t("contact.success.title", { name: message.name })}
      </h2>
      <p className="max-w-md text-fg-muted">
        {t("contact.success.body", { email: message.email })}
      </p>
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface-2/60 py-2 ps-5 pe-2">
        <div className="text-start">
          <p className="text-xs text-fg-subtle">{t("contact.success.reference")}</p>
          <p className="font-mono text-lg font-semibold tracking-wide text-fg select-all" dir="ltr">
            {message.reference}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => void copy()}
          aria-label={t("contact.success.copyReference")}
          title={t("contact.success.copyReference")}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </Button>
      </div>
      <p className="text-xs text-fg-subtle">{t("contact.success.demoNote")}</p>
      <Button variant="secondary" onClick={onReset}>
        {t("contact.success.another")}
      </Button>
    </div>
  );
}
