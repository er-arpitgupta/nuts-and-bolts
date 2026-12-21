import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { ShieldAlert } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { safeRedirect } from "@nb/platform/lib/redirect";
import { EmptyState, buttonVariants } from "@nb/ui";
import { useCurrentUser, usePermissions, type Permission } from "@/entities/user";
import { signedOutOn } from "./sign-out-marker";

/** Sends guests to /login?redirect=<current path> (FEAT-M1). */
export function RequireAuth({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const { pathname, search, key } = useLocation();
  if (!user) {
    // The user just signed out here and is on the way to the home page.
    if (signedOutOn(key)) return null;
    return <Navigate to={`/login?redirect=${encodeURIComponent(pathname + search)}`} replace />;
  }
  return <>{children}</>;
}

/** Shows a 403 state when the signed-in user lacks a permission. */
export function RequirePermission({
  permission,
  children,
}: {
  permission: Permission | "superAdmin";
  children: ReactNode;
}) {
  const { t } = useI18n();
  const { can, isSuperAdmin } = usePermissions();
  const allowed = permission === "superAdmin" ? isSuperAdmin : can(permission);
  if (allowed) return <>{children}</>;
  return (
    <EmptyState
      titleAs="h1"
      icon={<ShieldAlert />}
      title={t("errors.forbiddenTitle")}
      description={t("errors.forbiddenBody")}
      action={
        <Link to="/account" className={buttonVariants({ variant: "secondary" })}>
          {t("nav.dashboard")}
        </Link>
      }
    />
  );
}

/** Keeps signed-in users away from the login and registration pages. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const { search } = useLocation();
  if (user)
    return (
      <Navigate
        to={safeRedirect(new URLSearchParams(search).get("redirect"), "/account")}
        replace
      />
    );
  return <>{children}</>;
}
