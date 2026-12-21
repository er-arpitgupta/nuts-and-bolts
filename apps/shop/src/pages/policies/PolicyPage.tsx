import { useMemo, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import { ChevronDown, FileText, Printer } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { SITE_URL } from "@nb/platform/config/env";
import { Trans, useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Breadcrumbs, Button, EmptyState, PageContainer, buttonVariants } from "@nb/ui";
import {
  POLICIES,
  POLICY_IDS,
  POLICY_LINKS,
  isPolicyId,
  policyKey,
  sectionAnchor,
  sectionKey,
  usePolicyValues,
  type Policy,
  type PolicySection,
  type PolicyValues,
} from "@/entities/content";
import { ConsentCategoriesList, CookieSettingsButton } from "./ui/ConsentCategoriesList";
import { DeliveryOptionsTable } from "./ui/DeliveryOptionsTable";

const linkClass = "font-medium text-primary underline underline-offset-2 hover:no-underline";

const tags = Object.fromEntries(
  Object.entries(POLICY_LINKS).map(([tag, to]) => [
    tag,
    (children: ReactNode) => (
      <Link to={to} className={linkClass}>
        {children}
      </Link>
    ),
  ])
);

/** A policy date (YYYY-MM-DD) as a local calendar day, so time zones don't shift it. */
const policyDate = (day: string) => new Date(`${day}T12:00:00`);

function Toc({ policy, className }: { policy: Policy; className?: string }) {
  const { t } = useI18n();
  return (
    <ol className={cn("flex flex-col gap-0.5 text-sm", className)}>
      {policy.sections.map((section, index) => (
        <li key={section.id}>
          <a
            href={`#${sectionAnchor(policy.id, section.id)}`}
            className="flex gap-2 rounded-lg px-3 py-1.5 text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <span className="text-fg-subtle tabular-nums" aria-hidden="true">
              {index + 1}.
            </span>
            {t(sectionKey(policy.id, section.id, "title"))}
          </a>
        </li>
      ))}
    </ol>
  );
}

function Widget({ section, values }: { section: PolicySection; values: PolicyValues }) {
  switch (section.widget) {
    case "delivery-options":
      return <DeliveryOptionsTable values={values} />;
    case "consent-categories":
      return <ConsentCategoriesList />;
    case "cookie-settings":
      return <CookieSettingsButton />;
    default:
      return null;
  }
}

function PolicyNotFound() {
  const { t } = useI18n();
  usePageMeta({ title: t("policies.notFound.title"), noIndex: true });
  return (
    <PageContainer className="max-w-2xl py-16">
      <EmptyState
        titleAs="h1"
        icon={<FileText />}
        title={t("policies.notFound.title")}
        description={t("policies.notFound.body")}
        action={
          <ul className="flex flex-wrap justify-center gap-2">
            {POLICY_IDS.map((id) => (
              <li key={id}>
                <Link to={`/policies/${id}`} className={buttonVariants({ variant: "secondary" })}>
                  {t(policyKey(id, "title"))}
                </Link>
              </li>
            ))}
          </ul>
        }
      />
    </PageContainer>
  );
}

function PolicyView({ policy }: { policy: Policy }) {
  const { t, formatDate } = useI18n();
  const values = usePolicyValues();
  const title = t(policyKey(policy.id, "title"));
  const description = t(policyKey(policy.id, "description"), values);
  const updated = formatDate(policyDate(policy.updatedAt), "long");
  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: title,
      description,
      dateModified: policy.updatedAt,
      url: `${SITE_URL || window.location.origin}/policies/${policy.id}`,
    }),
    [title, description, policy]
  );
  usePageMeta({
    title,
    description,
    canonicalPath: `/policies/${policy.id}`,
    jsonLd,
  });

  return (
    <PageContainer>
      <Breadcrumbs
        className="mb-4 print:hidden"
        items={[{ label: t("common.home"), to: "/" }, { label: title }]}
      />
      <header className="mb-8 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl">{title}</h1>
          <p className="mt-2 text-fg-muted sm:text-lg">{description}</p>
          <p className="mt-3 text-sm text-fg-subtle">
            <time dateTime={policy.updatedAt}>{t("policies.updated", { date: updated })}</time>
          </p>
        </div>
        <Button
          variant="secondary"
          icon={<Printer aria-hidden="true" />}
          aria-label={t("policies.printLabel")}
          onClick={() => window.print()}
          className="self-start sm:self-auto print:hidden"
        >
          {t("policies.print")}
        </Button>
      </header>

      <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-labelledby="policy-toc" className="print:hidden">
          <details className="group rounded-2xl border border-border bg-surface p-2 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-3 py-2 font-semibold text-fg [&::-webkit-details-marker]:hidden">
              <span id="policy-toc">{t("policies.toc")}</span>
              <ChevronDown
                className="size-4 text-fg-subtle transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <Toc policy={policy} className="pb-1" />
          </details>
          <div className="sticky top-32 hidden lg:block">
            <p className="mb-2 px-3 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
              {t("policies.toc")}
            </p>
            <Toc policy={policy} />
          </div>
        </nav>

        <article className="max-w-3xl min-w-0">
          {policy.sections.map((section, index) => (
            <section
              key={section.id}
              id={sectionAnchor(policy.id, section.id)}
              aria-labelledby={`${sectionAnchor(policy.id, section.id)}-title`}
              className="scroll-mt-32 border-b border-border py-6 first:pt-0 last:border-0"
            >
              <h2
                id={`${sectionAnchor(policy.id, section.id)}-title`}
                className="text-xl font-semibold tracking-tight text-fg"
              >
                <span className="me-2 text-fg-subtle tabular-nums">{index + 1}.</span>
                {t(sectionKey(policy.id, section.id, "title"))}
              </h2>
              <div className="mt-3 flex flex-col gap-3 leading-relaxed text-fg-muted">
                {Array.from({ length: section.paragraphs }, (_, paragraph) => (
                  <p key={paragraph}>
                    <Trans
                      k={sectionKey(policy.id, section.id, `p${paragraph + 1}`)}
                      values={values}
                      tags={tags}
                    />
                  </p>
                ))}
              </div>
              <Widget section={section} values={values} />
            </section>
          ))}

          <aside className="mt-8 rounded-2xl border border-border bg-surface-2/60 p-5 print:hidden">
            <h2 className="font-semibold text-fg">{t("policies.questions.title")}</h2>
            <p className="mt-1 text-sm text-fg-muted">{t("policies.questions.body")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to="/help" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                {t("shell.help")}
              </Link>
              <Link to="/contact" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                {t("shell.contact")}
              </Link>
            </div>
          </aside>

          <nav aria-labelledby="policy-others" className="mt-8 print:hidden">
            <h2 id="policy-others" className="mb-3 text-sm font-semibold text-fg">
              {t("policies.other")}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {POLICY_IDS.filter((id) => id !== policy.id).map((id) => (
                <li key={id}>
                  <Link
                    to={`/policies/${id}`}
                    className="inline-flex rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-fg-muted transition-colors hover:border-primary/40 hover:text-fg"
                  >
                    {t(policyKey(id, "title"))}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </article>
      </div>
    </PageContainer>
  );
}

/** Policy pages: shipping, returns, privacy, terms and cookies (unknown ids show a not-found page). */
export default function PolicyPage() {
  const { policy } = useParams();
  if (!isPolicyId(policy)) return <PolicyNotFound />;
  return <PolicyView key={policy} policy={POLICIES[policy]} />;
}
