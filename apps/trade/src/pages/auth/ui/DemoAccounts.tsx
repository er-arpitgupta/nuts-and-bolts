import { ArrowRight, ClipboardCheck, ShieldCheck, ShoppingCart } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Spinner } from "@nb/ui";
import { DEMO_ACCOUNTS, type DemoAccount } from "../model/demo";

const META = {
  buyer: { icon: ShoppingCart, role: "account.role.buyer", hint: "auth.demo.buyer" },
  approver: { icon: ClipboardCheck, role: "account.role.approver", hint: "auth.demo.approver" },
  operator: { icon: ShieldCheck, role: "account.role.superAdmin", hint: "auth.demo.operator" },
} as const;

/** One-click sign-in as one of the seeded demo users (fills the form and submits it). */
export function DemoAccounts({
  onSelect,
  pendingId,
  disabled,
}: {
  onSelect: (account: DemoAccount) => void;
  pendingId: string | null;
  disabled: boolean;
}) {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="demo-accounts-title"
      className="mt-8 rounded-2xl border border-dashed border-border-strong bg-surface-2/40 p-4 sm:p-5"
    >
      <h2 id="demo-accounts-title" className="text-sm font-semibold text-fg">
        {t("auth.demo.title")}
      </h2>
      <p className="mt-0.5 text-xs text-fg-muted">{t("auth.demo.description")}</p>
      <ul className="mt-3 flex flex-col gap-2">
        {DEMO_ACCOUNTS.map((account) => {
          const meta = META[account.id];
          const Icon = meta.icon;
          const role = t(meta.role);
          return (
            <li key={account.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(account)}
                className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 text-start shadow-xs transition-[border-color,box-shadow,transform] hover:border-primary/50 hover:shadow-card active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {/* The spoken name ("Sign in as Buyer (…)") contains the visible role (WCAG 2.5.3). */}
                <span className="sr-only">
                  {t("auth.demo.signInAs", { role, email: account.email })}
                </span>
                <span
                  className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-soft-fg"
                  aria-hidden="true"
                >
                  {pendingId === account.id ? (
                    <Spinner className="size-4" />
                  ) : (
                    <Icon className="size-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2" aria-hidden="true">
                    <span className="text-sm font-semibold text-fg">{role}</span>
                    <span className="truncate text-xs text-fg-subtle">{account.email}</span>
                  </span>
                  <span className="block text-xs text-fg-muted">{t(meta.hint)}</span>
                </span>
                <ArrowRight
                  className="size-4 shrink-0 flip-rtl text-fg-subtle transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
