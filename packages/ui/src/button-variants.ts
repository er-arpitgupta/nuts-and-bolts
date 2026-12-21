import { cn } from "@nb/platform/lib/cn";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "danger" | "soft" | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-fg shadow-xs hover:bg-primary-hover active:bg-primary-hover disabled:bg-primary/60",
  secondary:
    "bg-surface text-fg border border-border shadow-xs hover:bg-surface-2 hover:border-border-strong",
  outline: "border border-primary/40 text-primary hover:bg-primary-soft",
  ghost: "text-fg-muted hover:bg-surface-2 hover:text-fg",
  danger: "bg-danger text-white shadow-xs hover:bg-danger/90 dark:text-bg",
  soft: "bg-primary-soft text-primary-soft-fg hover:bg-primary-soft/70",
  link: "h-auto px-0 text-primary underline-offset-4 hover:underline",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-lg px-3 text-sm",
  md: "h-10 gap-2 rounded-lg px-4 text-sm",
  lg: "h-12 gap-2 rounded-xl px-6 text-base",
  icon: "size-10 rounded-lg",
  "icon-sm": "size-8 rounded-lg",
};

/** Class names for anything that should look like a button (e.g. a router <Link>). */
export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-150 select-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0",
    SIZES[size],
    VARIANTS[variant],
    variant === "link" && "h-auto active:scale-100",
    className
  );
}
