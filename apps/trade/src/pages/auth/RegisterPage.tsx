import { useState } from "react";
import { Link } from "react-router";
import { ClipboardList, SearchCheck, Store } from "lucide-react";
import { Trans, useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import type { TradeApplication } from "@/entities/application";
import { AuthHeading } from "./ui/AuthParts";
import { ApplicationForm } from "./ui/ApplicationForm";
import { ApplicationSubmitted } from "./ui/ApplicationSubmitted";

/** How an application works, in three steps. */
function ApplySteps() {
  const { t } = useI18n();
  const steps = [
    { icon: ClipboardList, text: t("apply.steps.apply") },
    { icon: SearchCheck, text: t("apply.steps.review") },
    { icon: Store, text: t("apply.steps.open") },
  ];
  return (
    <section aria-labelledby="apply-steps" className="mb-8">
      <h2 id="apply-steps" className="sr-only">
        {t("apply.steps.label")}
      </h2>
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map(({ icon: Icon, text }, index) => (
          <li
            key={text}
            className="flex animate-fade-up items-start gap-3 rounded-xl border border-border bg-surface-2/60 p-3 text-sm text-fg"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-soft-fg">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 pt-1">{text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** `/register`: apply for a trade account (reviewed by the store before the account opens). */
export default function RegisterPage() {
  const { t } = useI18n();
  usePageMeta({ title: t("apply.title"), description: t("apply.subtitle"), noIndex: true });
  const [submitted, setSubmitted] = useState<TradeApplication | null>(null);

  if (submitted) return <ApplicationSubmitted application={submitted} />;

  return (
    <div>
      <AuthHeading title={t("apply.title")} subtitle={t("apply.subtitle")} />
      <ApplySteps />
      <ApplicationForm
        onSubmitted={(application) => {
          setSubmitted(application);
          window.scrollTo({ top: 0 });
        }}
      />
      <div className="mt-8 flex flex-col items-center gap-2 text-center text-sm text-fg-muted">
        <p>
          <Trans
            k="auth.register.haveAccount"
            tags={{
              login: (children) => (
                <Link to="/login" className="font-medium text-primary hover:underline">
                  {children}
                </Link>
              ),
            }}
          />
        </p>
        <Link to="/register/status" className="font-medium text-primary hover:underline">
          {t("apply.status.check")}
        </Link>
      </div>
    </div>
  );
}
