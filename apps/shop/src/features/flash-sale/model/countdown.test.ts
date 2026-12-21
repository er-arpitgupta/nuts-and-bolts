import { describe, expect, it } from "vitest";
import { clockText, isoDuration, timeLeft } from "./countdown";

describe("countdown", () => {
  it("splits the time left into days, hours, minutes and seconds", () => {
    const now = Date.UTC(2026, 11, 17, 10, 0, 0);
    const left = timeLeft(now + ((26 * 60 + 5) * 60 + 9) * 1000 + 400, now);
    expect(left).toMatchObject({ days: 1, hours: 2, minutes: 5, seconds: 9 });
    expect(clockText(left)).toBe("02:05:09");
    expect(isoDuration(left)).toBe("P1DT2H5M9S");
    expect(isoDuration(timeLeft(now + 61_000, now))).toBe("PT0H1M1S");
  });

  it("stops at zero once the time has passed", () => {
    const left = timeLeft(1000, 5000);
    expect(left).toEqual({ totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0 });
    expect(clockText(left)).toBe("00:00:00");
  });
});
