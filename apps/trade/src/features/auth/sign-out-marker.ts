/**
 * Remembers the history entry the user signed out on. Signing out clears the session at once,
 * while the move to the home page may still be loading; until it lands, guards on that entry
 * must not treat the user as a guest who needs to sign in (which would redirect to /login).
 */
let signedOutEntry: string | null = null;

export function markSignedOut(locationKey: string) {
  signedOutEntry = locationKey;
}

export function signedOutOn(locationKey: string) {
  return signedOutEntry === locationKey;
}
