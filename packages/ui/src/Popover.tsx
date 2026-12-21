import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Link, type LinkProps } from "react-router";
import { cn } from "@nb/platform/lib/cn";
import { FloatingPanel } from "./FloatingPanel";

/**
 * Anchored popover: closes on outside click, Escape (focus returns to the trigger) and when focus
 * leaves it. `align` is logical, so "end" means right in LTR and left in RTL. The panel is placed
 * in the top layer and kept inside the viewport (flips above the trigger when there is no room
 * below), so scrolling containers, dialogs and sticky headers never clip it.
 */

export interface PopoverTriggerProps {
  id: string;
  "aria-expanded": boolean;
  "aria-controls": string;
  "aria-haspopup": "menu" | "dialog" | "listbox";
  onClick: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

const focusById = (id: string) => document.getElementById(id)?.focus();

export function Popover({
  trigger,
  children,
  align = "end",
  role = "dialog",
  label,
  className,
  open: openProp,
  onOpenChange,
  panelClassName,
  matchWidth = false,
}: {
  trigger: (props: PopoverTriggerProps, open: boolean) => ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "start" | "end" | "center";
  role?: "dialog" | "menu" | "listbox";
  label?: string;
  className?: string;
  panelClassName?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Make the panel at least ("min") or exactly ("exact") as wide as the trigger. */
  matchWidth?: false | "min" | "exact";
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [openedByKeyboard, setOpenedByKeyboard] = useState(false);
  const open = openProp ?? internalOpen;
  const id = useId();
  const triggerId = `${id}-trigger`;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      setInternalOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange]
  );

  /** Closes and returns focus to the trigger (used by menu items and Escape). */
  const close = useCallback(() => {
    setOpen(false);
    focusById(triggerId);
  }, [setOpen, triggerId]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        focusById(triggerId);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    if (role === "menu") {
      const first = panelRef.current?.querySelector<HTMLElement>(
        '[role^="menuitem"]:not([aria-disabled="true"])'
      );
      if (openedByKeyboard) first?.focus();
      else panelRef.current?.focus();
    }
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, setOpen, role, triggerId, openedByKeyboard]);

  return (
    <div
      ref={wrapperRef}
      className={cn("relative inline-flex", className)}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (open && next && !event.currentTarget.contains(next)) setOpen(false);
      }}
    >
      {trigger(
        {
          id: triggerId,
          "aria-expanded": open,
          "aria-controls": id,
          "aria-haspopup": role,
          onClick: () => {
            setOpenedByKeyboard(false);
            setOpen(!open);
          },
          onKeyDown: (event) => {
            if (
              role === "menu" &&
              !open &&
              (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ")
            ) {
              event.preventDefault();
              setOpenedByKeyboard(true);
              setOpen(true);
            }
          },
        },
        open
      )}
      {open && (
        <FloatingPanel
          anchor={triggerId}
          align={align}
          matchWidth={matchWidth}
          gap={8}
          panelRef={panelRef}
          id={id}
          role={role}
          aria-label={label}
          tabIndex={-1}
          className={cn(
            "min-w-48 animate-scale-in rounded-xl border border-border bg-surface p-1.5 text-fg shadow-pop outline-none",
            panelClassName
          )}
          onKeyDown={role === "menu" ? moveMenuFocus : undefined}
        >
          {typeof children === "function" ? children(close) : children}
        </FloatingPanel>
      )}
    </div>
  );
}

function moveMenuFocus(event: KeyboardEvent<HTMLDivElement>) {
  const panel = event.currentTarget;
  const items = [
    ...panel.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])'),
  ];
  if (!items.length) return;
  const index = items.indexOf(document.activeElement as HTMLElement);
  const focus = (next: number) => {
    event.preventDefault();
    items[(next + items.length) % items.length]?.focus();
  };
  if (event.key === "ArrowDown") focus(index + 1);
  else if (event.key === "ArrowUp") focus(index - 1);
  else if (event.key === "Home") focus(0);
  else if (event.key === "End") focus(items.length - 1);
}

const itemClass =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-fg transition-colors outline-none hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-fg-subtle";

export function MenuItem({
  onSelect,
  children,
  icon,
  danger,
  disabled,
  checked,
  className,
}: {
  onSelect: () => void;
  children: ReactNode;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  /** Renders as a menuitemradio with this checked state. */
  checked?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role={checked === undefined ? "menuitem" : "menuitemradio"}
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      tabIndex={-1}
      onClick={() => !disabled && onSelect()}
      className={cn(
        itemClass,
        danger && "text-danger [&_svg]:text-danger",
        checked && "bg-primary-soft/60 font-medium",
        className
      )}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}

export function MenuLink({
  icon,
  children,
  className,
  ...props
}: LinkProps & { icon?: ReactNode }) {
  return (
    <Link role="menuitem" tabIndex={-1} className={cn(itemClass, className)} {...props}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </Link>
  );
}

export const MenuSeparator = () => (
  <div role="separator" className="-mx-1.5 my-1.5 h-px bg-border" />
);

export const MenuLabel = ({ children }: { children: ReactNode }) => (
  <div className="px-2.5 pt-1.5 pb-1 text-xs font-medium tracking-wide text-fg-subtle uppercase">
    {children}
  </div>
);
