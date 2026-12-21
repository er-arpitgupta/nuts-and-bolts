import { useId } from "react";
import { Link } from "react-router";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { APP_NAME } from "@nb/platform/config/env";

/** Hex-nut mark. Vector, so it stays crisp and follows the light/dark theme and brand colours. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-primary)" />
          <stop offset="1" stopColor="var(--color-accent)" />
        </linearGradient>
      </defs>
      <path d="M20 2.5 35.2 11.25v17.5L20 37.5 4.8 28.75v-17.5z" fill={`url(#${id}-g)`} />
      <circle cx="20" cy="20" r="7.5" fill="var(--color-surface)" />
      <circle cx="20" cy="20" r="3.25" fill={`url(#${id}-g)`} opacity="0.35" />
    </svg>
  );
}

/** The storefront suffix of the app name: "Nuts & Bolts Trade" -> "Trade". */
const SUFFIX = APP_NAME.replace(/^Nuts\s*&\s*Bolts\s*/i, "");

/** Mark + "Nuts & Bolts" wordmark + the storefront suffix ("Trade", "Shop") as a tag. */
export function Logo({
  className,
  compact = false,
  wordmarkFrom,
}: {
  className?: string;
  compact?: boolean;
  /** Show the site name only from this breakpoint up (the mark alone on phones). */
  wordmarkFrom?: "sm" | "md";
}) {
  const { t } = useI18n();
  return (
    <Link
      to="/"
      aria-label={t("nav.homeLink", { app: APP_NAME })}
      className={cn("flex shrink-0 items-center gap-2 rounded-lg", className)}
    >
      <LogoMark />
      {!compact && (
        <span
          className={cn(
            "items-center gap-1.5 text-lg leading-none font-bold tracking-tight text-fg",
            wordmarkFrom === "sm"
              ? "hidden sm:flex"
              : wordmarkFrom === "md"
                ? "hidden md:flex"
                : "flex"
          )}
        >
          <span>
            Nuts <span className="text-accent">&amp;</span> Bolts
          </span>
          {/* Keeps the visible text "Nuts & Bolts Trade" contained in the link name (WCAG 2.5.3). */}
          {SUFFIX && " "}
          {SUFFIX && (
            <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-[0.6875rem] font-semibold tracking-wide text-primary-soft-fg uppercase">
              {SUFFIX}
            </span>
          )}
        </span>
      )}
    </Link>
  );
}
