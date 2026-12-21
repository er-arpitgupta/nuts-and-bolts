import { ClipboardPaste, Eraser } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Field, Textarea } from "@nb/ui";

/** "Paste list": free text, parsed live (see parsePastedText). */
export function PasteInput({
  value,
  onChange,
  lineCount,
  example,
}: {
  value: string;
  onChange: (value: string) => void;
  lineCount: number;
  /** Sample text built from real SKUs, inserted by "Insert example". */
  example: string;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-3">
      <Field label={t("quickOrder.paste.label")} hint={t("quickOrder.paste.hint")}>
        <Textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={10}
          spellCheck={false}
          autoComplete="off"
          placeholder={t("quickOrder.paste.placeholder")}
          className="min-h-56 font-mono text-[0.8125rem] leading-6"
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<ClipboardPaste aria-hidden="true" />}
          onClick={() => onChange(example)}
          disabled={!example}
        >
          {t("quickOrder.paste.example")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<Eraser aria-hidden="true" />}
          onClick={() => onChange("")}
          disabled={!value}
        >
          {t("common.clear")}
        </Button>
        <span className="ms-auto text-xs text-fg-subtle tabular-nums" aria-live="polite">
          {t("quickOrder.paste.lines", { count: lineCount })}
        </span>
      </div>
    </div>
  );
}
