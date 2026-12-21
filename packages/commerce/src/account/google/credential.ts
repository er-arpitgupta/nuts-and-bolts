import { jwtDecode } from "jwt-decode";
import type { MessageKey } from "@nb/platform/i18n";

const GOOGLE_ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);

interface GoogleClaims {
  aud?: string;
  iss?: string;
  exp?: number;
  email?: string;
  email_verified?: boolean;
  name?: string;
}

export type GoogleResult =
  { ok: true; profile: { email: string; name: string } } | { ok: false; error: MessageKey };

/**
 * Decodes a Google ID token and checks audience, issuer, expiry and e-mail verification (SEC-03).
 * The signature can only be verified on a server with Google's public keys.
 */
export function parseGoogleCredential(
  credential: string,
  { clientId, now = Date.now() }: { clientId?: string; now?: number } = {}
): GoogleResult {
  let claims: GoogleClaims;
  try {
    claims = jwtDecode<GoogleClaims>(credential);
  } catch {
    return { ok: false, error: "auth.googleInvalid" };
  }
  if (clientId && claims.aud !== clientId) return { ok: false, error: "auth.googleInvalid" };
  if (!claims.iss || !GOOGLE_ISSUERS.has(claims.iss))
    return { ok: false, error: "auth.googleInvalid" };
  if (!claims.exp || claims.exp * 1000 <= now) return { ok: false, error: "auth.googleExpired" };
  if (claims.email_verified === false || !claims.email)
    return { ok: false, error: "auth.googleUnverified" };
  return { ok: true, profile: { email: claims.email, name: claims.name || claims.email } };
}
