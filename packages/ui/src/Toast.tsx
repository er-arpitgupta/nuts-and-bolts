import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { toast, useToastStore, type ToastItem } from "./toast-store";

const ICONS = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle };
const ICON_TONE = {
  success: "text-success",
  error: "text-danger",
  info: "text-info",
  warning: "text-warning",
};

function ToastCard({ item }: { item: ToastItem }) {
  const { t } = useI18n();
  const [paused, setPaused] = useState(false);
  const remaining = useRef(item.duration);
  const Icon = ICONS[item.tone];

  useEffect(() => {
    if (paused) return;
    const started = Date.now();
    const timer = setTimeout(() => toast.dismiss(item.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - started;
    };
  }, [paused, item.id]);

  return (
    <li
      className="pointer-events-auto flex w-full animate-fade-up items-start gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-pop"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", ICON_TONE[item.tone])} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-fg">{item.title}</p>
        {item.description && <p className="mt-0.5 text-sm text-fg-muted">{item.description}</p>}
        {item.action && (
          <button
            type="button"
            className="mt-1.5 cursor-pointer text-sm font-semibold text-primary hover:underline"
            onClick={() => {
              item.action?.onClick();
              toast.dismiss(item.id);
            }}
          >
            {item.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => toast.dismiss(item.id)}
        aria-label={t("common.dismiss")}
        className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-fg-subtle hover:bg-surface-2 hover:text-fg"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </li>
  );
}

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const { t } = useI18n();
  return (
    <section
      aria-label={t("common.notifications")}
      aria-live="polite"
      aria-relevant="additions"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-[60] md:inset-x-auto md:end-6 md:bottom-6 md:w-96"
    >
      <ol className="flex flex-col gap-2">
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} />
        ))}
      </ol>
    </section>
  );
}
