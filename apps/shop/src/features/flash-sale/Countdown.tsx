import { useI18n } from "@nb/platform/i18n";
import { cn } from "@nb/platform/lib/cn";
import { clockText, isoDuration, timeLeft } from "./model/countdown";
import { useSecondClock } from "./useSecondClock";

/**
 * Live "Ends in 05:12:09" countdown (or "Starts in" for upcoming sales). The ticking clock is
 * hidden from screen readers, which get the time left in words, updated once a minute.
 */
export function Countdown({
  until,
  kind = "ends",
  className,
  clockClassName,
  hideLabel = false,
}: {
  /** Epoch ms. */
  until: number;
  kind?: "ends" | "starts";
  className?: string;
  clockClassName?: string;
  /** Visually hide "Ends in" (still announced). */
  hideLabel?: boolean;
}) {
  const { t, formatList } = useI18n();
  const now = useSecondClock();
  const left = timeLeft(until, now);
  if (left.totalMs <= 0)
    return <span className={className}>{t("collections.countdown.ended")}</span>;

  const label =
    kind === "ends" ? t("collections.countdown.endsIn") : t("collections.countdown.startsIn");
  const parts = [
    left.days > 0 ? t("collections.countdown.days", { count: left.days }) : null,
    left.hours > 0 ? t("collections.countdown.hours", { count: left.hours }) : null,
    left.minutes > 0 ? t("collections.countdown.minutes", { count: left.minutes }) : null,
  ].filter((part): part is string => part !== null);
  const spoken = parts.length ? formatList(parts) : t("collections.countdown.lessThanMinute");

  return (
    <span role="timer" className={cn("inline-flex items-center gap-1.5 tabular-nums", className)}>
      <span className="sr-only">{`${label} ${spoken}`}</span>
      {!hideLabel && <span aria-hidden="true">{label}</span>}
      <time
        aria-hidden="true"
        dateTime={isoDuration(left)}
        className={cn("font-semibold", clockClassName)}
      >
        {left.days > 0 && `${t("collections.countdown.daysShort", { count: left.days })} `}
        {clockText(left)}
      </time>
    </span>
  );
}
