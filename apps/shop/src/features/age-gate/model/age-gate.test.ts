import { describe, expect, it } from "vitest";
import { ageStatus, checkBirthDate } from "./age-gate";
import { useAgeConfirmation } from "./session";

const today = new Date(2026, 11, 17);

describe("age gate", () => {
  it("lets anyone buy unrestricted products", () => {
    expect(ageStatus({ restricted: false, birthDate: "2015-01-01", confirmed: false, today })).toBe(
      "verified"
    );
  });

  it("checks customers' birth dates and asks everyone else once per visit", () => {
    const check = (birthDate: string | null, confirmed = false) =>
      ageStatus({ restricted: true, birthDate, confirmed, today });
    expect(check("1990-05-01")).toBe("verified");
    expect(check("2010-05-01", true)).toBe("underage");
    expect(check("2008-12-17")).toBe("verified");
    expect(check("2008-12-18")).toBe("underage");
    expect(check(null)).toBe("required");
    expect(check(null, true)).toBe("verified");
  });

  it("validates the typed birth date", () => {
    expect(checkBirthDate("", today)).toBe("required");
    expect(checkBirthDate("17/12/1990", today)).toBe("invalid");
    expect(checkBirthDate("1990-02-31", today)).toBe("invalid");
    expect(checkBirthDate("1850-01-01", today)).toBe("invalid");
    expect(checkBirthDate("2027-01-01", today)).toBe("invalid");
    expect(checkBirthDate("2012-06-01", today)).toBe("underage");
    expect(checkBirthDate("1992-04-18", today)).toBeNull();
  });

  it("remembers the confirmation for the tab session", () => {
    useAgeConfirmation.getState().reset();
    expect(useAgeConfirmation.getState().confirmed).toBe(false);
    useAgeConfirmation.getState().confirm();
    expect(useAgeConfirmation.getState().confirmed).toBe(true);
    expect(
      sessionStorage.getItem("nbs:age-confirmed") ?? sessionStorage.getItem("nb:age-confirmed")
    ).toBe("1");
    useAgeConfirmation.getState().reset();
    expect(useAgeConfirmation.getState().confirmed).toBe(false);
  });
});
