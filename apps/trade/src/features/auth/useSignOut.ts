import { useLocation, useNavigate } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { toast } from "@nb/ui";
import { logout } from "@/entities/user";
import { markSignedOut } from "./sign-out-marker";

/**
 * Signs out at once, confirms with a toast and returns to the home page. Private pages stay
 * blank instead of redirecting to the login page while the home page loads (see sign-out-marker).
 */
export function useSignOut() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { key } = useLocation();
  return async () => {
    markSignedOut(key);
    logout();
    toast.info(t("auth.signedOut"));
    await navigate("/", { replace: true });
  };
}
