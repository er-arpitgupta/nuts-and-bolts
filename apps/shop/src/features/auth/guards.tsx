import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useCurrentCustomer } from "@/entities/customer";

const here = (location: { pathname: string; search: string }) =>
  encodeURIComponent(`${location.pathname}${location.search}`);

/** Signed-in customers only; guests go to sign-in and come back afterwards. */
export function RequireCustomer({ children }: { children: ReactNode }) {
  const customer = useCurrentCustomer();
  const location = useLocation();
  if (!customer) return <Navigate to={`/login?redirect=${here(location)}`} replace />;
  return <>{children}</>;
}

/** Store operators only (the back office). */
export function RequireOperator({ children }: { children: ReactNode }) {
  const customer = useCurrentCustomer();
  const location = useLocation();
  if (!customer) return <Navigate to={`/login?redirect=${here(location)}`} replace />;
  if (!customer.isOperator) return <Navigate to="/account" replace />;
  return <>{children}</>;
}

/** Sign-in pages: signed-in customers continue to `?redirect=` (or their account). */
export function GuestOnly({ children }: { children: ReactNode }) {
  const customer = useCurrentCustomer();
  const location = useLocation();
  if (customer) {
    const target = new URLSearchParams(location.search).get("redirect");
    const safe = target && target.startsWith("/") && !target.startsWith("//") ? target : "/account";
    return <Navigate to={safe} replace />;
  }
  return <>{children}</>;
}
