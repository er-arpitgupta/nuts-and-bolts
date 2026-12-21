import { useId, useState } from "react";
import { Download, FileSpreadsheet, UploadCloud, X } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { Alert, Button } from "@nb/ui";

const MAX_BYTES = 1024 * 1024;

/** "Upload CSV": drop zone + file input, template download, loaded-file summary. */
export function CsvUpload({
  file,
  onFile,
  onRemove,
  onDownloadTemplate,
}: {
  file: { name: string; rows: number } | null;
  /** Receives the file text; returns false when it has no rows. */
  onFile: (name: string, text: string) => boolean;
  onRemove: () => void;
  onDownloadTemplate: () => void;
}) {
  const { t } = useI18n();
  const inputId = useId();
  const hintId = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  const read = async (selected: File) => {
    setError(null);
    if (!/\.(csv|txt|tsv)$/i.test(selected.name) && !/^text\//.test(selected.type)) {
      setError("quickOrder.upload.invalidType");
      return;
    }
    if (selected.size > MAX_BYTES) {
      setError("quickOrder.upload.tooLarge");
      return;
    }
    try {
      const text = await selected.text();
      if (!onFile(selected.name, text)) setError("quickOrder.upload.empty");
    } catch {
      setError("quickOrder.upload.readError");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const dropped = event.dataTransfer.files[0];
          if (dropped) void read(dropped);
        }}
      >
        <label
          htmlFor={inputId}
          className={cn(
            "flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors has-focus-visible:border-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/25",
            dragging
              ? "border-primary bg-primary-soft/60"
              : "border-border-strong bg-surface-2/40 hover:border-primary hover:bg-primary-soft/30"
          )}
        >
          <span
            className={cn(
              "grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary-soft-fg transition-transform",
              dragging && "scale-110"
            )}
          >
            <UploadCloud className="size-6" aria-hidden="true" />
          </span>
          <span className="font-medium text-fg">
            {dragging ? t("quickOrder.upload.dropActive") : t("quickOrder.upload.drop")}
          </span>
          <span id={hintId} className="text-xs text-fg-subtle">
            {t("quickOrder.upload.hint")}
          </span>
          <input
            id={inputId}
            type="file"
            accept=".csv,.txt,.tsv,text/csv,text/plain"
            aria-describedby={hintId}
            className="sr-only"
            onChange={(event) => {
              const selected = event.target.files?.[0];
              if (selected) void read(selected);
              event.target.value = "";
            }}
          />
        </label>
      </div>

      {error && <Alert tone="danger">{t(error)}</Alert>}

      {file && (
        <div className="flex animate-fade-in items-center gap-3 rounded-xl border border-border bg-surface p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-success-soft text-success">
            <FileSpreadsheet className="size-4.5" aria-hidden="true" />
          </span>
          <p className="min-w-0 flex-1 truncate text-sm text-fg" aria-live="polite">
            {t("quickOrder.upload.loaded", { count: file.rows, name: file.name })}
          </p>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onRemove}
            aria-label={t("quickOrder.upload.remove")}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      )}

      <div>
        <Button
          variant="secondary"
          size="sm"
          icon={<Download aria-hidden="true" />}
          onClick={onDownloadTemplate}
        >
          {t("quickOrder.upload.template")}
        </Button>
      </div>
    </div>
  );
}
