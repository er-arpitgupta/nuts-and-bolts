import { useNavigate } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { toast } from "@nb/ui";
import { logout } from "@/entities/customer";

/** Signs out, confirms with a toast and goes to the home page. */
export function useSignOut() {
  const { t } = useI18n();
  const navigate = useNavigate();
  return () => {
    logout();
    toast.info(t("shell.signedOut"));
    void navigate("/");
  };
}
