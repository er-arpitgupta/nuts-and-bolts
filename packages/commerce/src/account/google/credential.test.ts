import { describe, expect, it } from "vitest";
import { parseGoogleCredential } from "./credential";

describe("Google credentials (SEC-03)", () => {
  const token = (claims: Record<string, unknown>) =>
    `header.${btoa(JSON.stringify(claims)).replace(/=+$/, "")}.signature`;
  const now = Date.UTC(2026, 0, 1);
  const valid = {
    aud: "client",
    iss: "https://accounts.google.com",
    exp: now / 1000 + 600,
    email: "g@x.test",
    email_verified: true,
    name: "G",
  };

  it("accepts a token for this client and returns the profile", () => {
    expect(parseGoogleCredential(token(valid), { clientId: "client", now })).toEqual({
      ok: true,
      profile: { email: "g@x.test", name: "G" },
    });
  });

  it.each([
    ["another audience", { aud: "other" }, "auth.googleInvalid"],
    ["another issuer", { iss: "https://evil.test" }, "auth.googleInvalid"],
    ["an expired token", { exp: now / 1000 - 1 }, "auth.googleExpired"],
    ["an unverified e-mail", { email_verified: false }, "auth.googleUnverified"],
  ])("rejects %s", (_label, override, error) => {
    expect(
      parseGoogleCredential(token({ ...valid, ...override }), { clientId: "client", now })
    ).toEqual({ ok: false, error });
  });

  it("rejects garbage", () => {
    expect(parseGoogleCredential("not-a-jwt", { clientId: "client", now })).toEqual({
      ok: false,
      error: "auth.googleInvalid",
    });
  });
});
