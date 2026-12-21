import { Outlet, ScrollRestoration, useMatches } from "react-router";
import { BadgePercent, Clock3, SearchCheck, ShieldCheck, Truck } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Toaster } from "@nb/ui";
import { LanguageMenu, ThemeMenu } from "@nb/commerce/preferences";
import { Logo } from "@nb/commerce/shell";
import { RouteProgress } from "./RootLayout";

/**
 * Split-screen layout for sign-in, the trade-account application and password reset. Routes with
 * `handle: { authWidth: "wide" }` (the application form) get a wider form column.
 */
export function AuthLayout() {
  const { t } = useI18n();
  const wide = useMatches().some(
    (match) => (match.handle as { authWidth?: string } | undefined)?.authWidth === "wide"
  );
  const points = [
    { icon: BadgePercent, text: t("auth.panel.pricing") },
    { icon: Clock3, text: t("auth.panel.terms") },
    { icon: ShieldCheck, text: t("auth.panel.approvals") },
    { icon: Truck, text: t("auth.panel.delivery") },
    { icon: SearchCheck, text: t("auth.panel.review") },
  ];
  return (
    <div
      className={cn(
        "grid min-h-dvh",
        wide
          ? "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
          : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
      )}
    >
      <RouteProgress />
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-1">
            <LanguageMenu />
            <ThemeMenu />
          </div>
        </div>
        <main
          id="main"
          tabIndex={-1}
          className={cn(
            "mx-auto flex w-full flex-1 flex-col justify-center py-10 focus:outline-none",
            wide ? "max-w-2xl" : "max-w-md"
          )}
        >
          <Outlet />
        </main>
      </div>
      <aside className="relative hidden bg-linear-to-br from-primary via-primary-hover to-[oklch(0.3_0.15_280)] text-white lg:block">
        {/* Stays in view while a long form scrolls. */}
        <div className="sticky top-0 flex h-dvh flex-col justify-end overflow-hidden p-12">
          <div
            className="absolute -end-24 -top-24 size-96 rounded-full bg-white/10 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="absolute -start-16 bottom-40 size-72 rounded-full bg-accent/30 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative max-w-lg">
            <p className="text-sm font-semibold tracking-wide text-white/70 uppercase">
              {t("brand.name")}
            </p>
            <h2 className="mt-3 text-4xl leading-tight font-semibold">{t("auth.panel.title")}</h2>
            <ul className="mt-8 flex flex-col gap-4">
              {points.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-white/90">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/15">
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}
