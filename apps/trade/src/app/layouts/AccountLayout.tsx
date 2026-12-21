import { Outlet } from "react-router";
import { RequireAuth } from "@/features/auth/guards";
import { AccountNav } from "@/widgets/account-nav/AccountNav";

/** Account and admin area: signed-in users only, sidebar navigation on large screens. */
export function AccountLayout() {
  return (
    <RequireAuth>
      <div className="container-page grid gap-6 py-6 md:py-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
        <AccountNav />
        <div className="min-w-0 animate-fade-in">
          <Outlet />
        </div>
      </div>
    </RequireAuth>
  );
}
