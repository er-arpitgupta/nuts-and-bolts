import { useCallback } from "react";
import { useI18n } from "@nb/platform/i18n";
import { toast } from "@nb/ui";
import { track } from "@/entities/analytics";
import type { Customer } from "@/entities/customer";
import { signInWithGoogle } from "@/entities/customer/api/auth";
import { welcomeCustomer } from "@/features/checkout-place-order/welcome";

/** Handles the Google credential: signs in (or creates the account) and reports problems. */
export function useGoogleSignIn(onSignedIn: (customer: Customer) => void, remember = true) {
  const { t } = useI18n();
  const onCredential = useCallback(
    async (credential: string) => {
      const result = await signInWithGoogle(credential, { remember });
      if (!result.ok) {
        toast.error(t(result.error));
        return;
      }
      if (result.created) welcomeCustomer(result.customer, "google");
      else track("login", { method: "google" });
      onSignedIn(result.customer);
    },
    [t, onSignedIn, remember]
  );
  const onError = useCallback(() => toast.error(t("auth.googleInvalid")), [t]);
  return { onCredential: (credential: string) => void onCredential(credential), onError };
}
