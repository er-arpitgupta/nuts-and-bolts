/**
 * Password hashing with PBKDF2-SHA-256 (Web Crypto). This is a front-end demo, so hashes still live
 * in the browser, but plain-text passwords are never stored. A real deployment hashes on a server.
 */

const ITERATIONS = 20_000;
const encoder = new TextEncoder();

const toHex = (bytes: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");

const fromHex = (hex: string) =>
  new Uint8Array((hex.match(/.{2}/g) ?? []).map((pair) => Number.parseInt(pair, 16)));

async function derive(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: ITERATIONS },
    key,
    256
  );
  return toHex(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `${toHex(salt)}:${await derive(password, salt)}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const [saltHex, hash] = stored.split(":");
  if (!saltHex || !hash) return false;
  const candidate = await derive(password, fromHex(saltHex));
  // Constant-time comparison.
  let diff = candidate.length ^ hash.length;
  for (let index = 0; index < Math.min(candidate.length, hash.length); index += 1)
    diff |= candidate.charCodeAt(index) ^ hash.charCodeAt(index);
  return diff === 0;
}
