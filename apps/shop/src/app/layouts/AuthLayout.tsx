import { Outlet } from "react-router";
import { Logo } from "@nb/commerce/shell";
import { Toaster } from "@nb/ui";
import { GuestOnly } from "@/features/auth/guards";

/** Sign-in, registration and password reset: a focused card without the shop chrome. */
export function AuthLayout() {
  return (
    <GuestOnly>
      <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-bg px-4 py-10">
        <div
          className="pointer-events-none absolute -end-24 -top-32 size-96 rounded-full bg-primary/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -start-24 -bottom-32 size-96 rounded-full bg-accent/10 blur-3xl"
          aria-hidden="true"
        />
        <Logo className="relative mb-8" />
        <main id="main" className="relative w-full max-w-md animate-fade-up">
          <Outlet />
        </main>
        <Toaster />
      </div>
    </GuestOnly>
  );
}
