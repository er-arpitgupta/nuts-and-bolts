import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Check, Copy, MailCheck, PartyPopper, PhoneCall, SearchCheck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Button, buttonVariants, toast } from "@nb/ui";
import type { TradeApplication } from "@/entities/application";

/** Confirmation after applying: the reference, what happens next and where to follow up. */
export function ApplicationSubmitted({ application }: { application: TradeApplication }) {
  const { t } = useI18n();
  const heading = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);

  // Announce the confirmation: focus moves from the (now removed) submit button to the heading.
  useEffect(() => heading.current?.focus(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(application.reference);
      setCopied(true);
      toast.success(t("common.copied"), { description: application.reference, duration: 2000 });
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error(t("product.copyFailed"));
    }
  };

  const steps = [
    { icon: SearchCheck, text: t("apply.submitted.step1") },
    { icon: PhoneCall, text: t("apply.submitted.step2", { phone: application.contact.phone }) },
    { icon: MailCheck, text: t("apply.submitted.step3", { email: application.contact.email }) },
  ];

  return (
    <div className="flex animate-fade-up flex-col gap-6">
      <div>
        <span
          className="mb-5 grid size-12 animate-scale-in place-items-center rounded-2xl bg-success-soft text-success [&_svg]:size-6"
          aria-hidden="true"
        >
          <PartyPopper />
        </span>
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-fg focus:outline-none sm:text-3xl"
        >
          {t("apply.submitted.title")}
        </h1>
        <p className="mt-2 text-sm text-fg-muted sm:text-base">
          {t("apply.submitted.body", {
            name: application.contact.name,
            company: application.company.legalName,
          })}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-card">
        <div className="min-w-0">
          <p className="text-xs font-medium text-fg-subtle">{t("apply.submitted.reference")}</p>
          <p className="font-mono text-xl font-semibold tracking-wide text-fg" dir="ltr">
            {application.reference}
          </p>
        </div>
        <Button
          variant={copied ? "soft" : "secondary"}
          size="sm"
          onClick={() => void copy()}
          icon={copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        >
          {t("apply.submitted.copy")}
        </Button>
      </div>

      <section aria-labelledby="application-next" className="flex flex-col gap-3">
        <h2 id="application-next" className="text-base font-semibold text-fg">
          {t("apply.submitted.next")}
        </h2>
        <ol className="flex flex-col gap-3">
          {steps.map(({ icon: Icon, text }, index) => (
            <li
              key={text}
              className="flex animate-fade-up items-start gap-3 text-sm text-fg"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-soft-fg">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="pt-1.5">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <Alert tone="info">{t("apply.submitted.keep")}</Alert>
      <p className="-mt-3 text-xs text-fg-subtle">{t("apply.submitted.demoNote")}</p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          to="/register/status"
          state={{ email: application.contact.email, reference: application.reference }}
          className={buttonVariants({ className: "w-full sm:w-auto" })}
        >
          {t("apply.status.check")}
        </Link>
        <Link
          to="/"
          className={buttonVariants({ variant: "secondary", className: "w-full sm:w-auto" })}
        >
          {t("errors.goHome")}
        </Link>
      </div>
    </div>
  );
}
