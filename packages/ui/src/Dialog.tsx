import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button } from "./Button";

type DialogVariant = "modal" | "drawer-end" | "drawer-start" | "sheet";
type DialogSize = "sm" | "md" | "lg" | "xl";

const SIZE: Record<DialogSize, string> = {
  sm: "w-[min(100%-2rem,26rem)]",
  md: "w-[min(100%-2rem,32rem)]",
  lg: "w-[min(100%-2rem,44rem)]",
  xl: "w-[min(100%-2rem,60rem)]",
};

const VARIANT: Record<DialogVariant, string> = {
  modal: "m-auto max-h-[min(90dvh,52rem)] rounded-2xl",
  "drawer-end": "ms-auto me-0 my-0 h-dvh max-h-dvh w-[min(100vw,28rem)] rounded-none",
  "drawer-start": "ms-0 me-auto my-0 h-dvh max-h-dvh w-[min(100vw-3rem,22rem)] rounded-none",
  sheet: "mx-0 mt-auto mb-0 max-h-[88dvh] w-full rounded-t-2xl",
};

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  variant?: DialogVariant;
  size?: DialogSize;
  /** Visually hide the title (it is still the accessible name). */
  hideTitle?: boolean;
  className?: string;
  bodyClassName?: string;
  /** Content shown in the header next to the title. */
  headerExtra?: ReactNode;
}

/**
 * Modal dialog, side drawer or bottom sheet built on the native <dialog> element: focus is moved
 * inside and trapped by the browser, Escape closes it, focus returns to the opener, and the page
 * behind is inert. Content stays mounted during the exit animation.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = "modal",
  size = "md",
  hideTitle = false,
  className,
  bodyClassName,
  headerExtra,
}: DialogProps) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const pointerDownOnBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  // Content renders whenever the dialog is open, and stays mounted while it animates out. Opening
  // never depends on a render-phase update (those can be dropped when another render interrupts).
  const [closing, setClosing] = useState(false);
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    setClosing(!open);
  }
  const present = open || closing;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) {
      const timer = setTimeout(() => setClosing(false), 320);
      return () => clearTimeout(timer);
    }
  }, [open]);

  return (
    // Backdrop clicks close the dialog; keyboard users press Escape (native cancel event).
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      data-variant={variant}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        pointerDownOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pointerDownOnBackdrop.current) onClose();
      }}
      className={cn(
        "dialog-panel flex-col overflow-hidden border border-border bg-surface p-0 text-fg shadow-pop open:flex",
        variant === "modal" && SIZE[size],
        VARIANT[variant],
        className
      )}
    >
      {present && (
        <>
          <header className="flex items-start gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0 flex-1">
              <h2
                id={titleId}
                className={cn("text-lg leading-7 font-semibold", hideTitle && "sr-only")}
              >
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="mt-0.5 text-sm text-fg-muted">
                  {description}
                </p>
              )}
            </div>
            {headerExtra}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label={t("common.closeDialog")}
              className="-me-1.5"
            >
              <X />
            </Button>
          </header>
          <div
            className={cn(
              "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4",
              bodyClassName
            )}
          >
            {children}
          </div>
          {footer && (
            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-surface-2/50 px-5 py-3">
              {footer}
            </footer>
          )}
        </>
      )}
    </dialog>
  );
}

/** Confirmation for destructive or important actions (UX-20). */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  tone = "danger",
  loading = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: ReactNode;
  tone?: "danger" | "primary";
  loading?: boolean;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {t("common.cancel")}
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {description && <p className="text-sm text-fg-muted">{description}</p>}
      {children}
    </Dialog>
  );
}
