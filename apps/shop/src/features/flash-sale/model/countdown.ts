/** Countdown arithmetic for flash sales (pure, unit-tested). */

interface TimeLeft {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Time from `now` until `until` (all zero once it has passed). */
export function timeLeft(until: number, now: number): TimeLeft {
  const totalMs = Math.max(until - now, 0);
  const totalSeconds = Math.floor(totalMs / 1000);
  return {
    totalMs,
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

const pad = (value: number) => String(value).padStart(2, "0");

/** "05:12:09" (hours, minutes and seconds; days are shown separately). */
export const clockText = ({ hours, minutes, seconds }: TimeLeft) =>
  `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

/** ISO 8601 duration for <time dateTime>, e.g. "P1DT5H12M9S". */
export const isoDuration = ({ days, hours, minutes, seconds }: TimeLeft) =>
  `P${days ? `${days}D` : ""}T${hours}H${minutes}M${seconds}S`;
