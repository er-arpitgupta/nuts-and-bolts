import { lazy, Suspense } from "react";
import { RequireOperator } from "@/features/auth/guards";
import { PageFallback } from "../router/route-elements";

/** The back-office frame is only downloaded by store operators. */
const AdminShell = lazy(() => import("./AdminShell"));

export function AdminLayout() {
  return (
    <RequireOperator>
      <Suspense fallback={<PageFallback />}>
        <AdminShell />
      </Suspense>
    </RequireOperator>
  );
}
