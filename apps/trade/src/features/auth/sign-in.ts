import { applicationSignInError } from "@/entities/application";
import { login, type AuthResult } from "@/entities/user";

/**
 * Email and password sign-in. When the email has no account yet but a trade-account application
 * is pending or was declined, the result says so instead of "wrong email or password".
 */
export async function signIn(input: {
  email: string;
  password: string;
  remember?: boolean;
}): Promise<AuthResult> {
  const result = await login(input);
  if (result.ok || result.error !== "auth.invalidCredentials") return result;
  return { ok: false, error: applicationSignInError(input.email) ?? result.error };
}
