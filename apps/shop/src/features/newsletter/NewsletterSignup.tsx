import { lazy, Suspense } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Skeleton } from "@nb/ui";

const NewsletterForm = lazy(() => import("./NewsletterForm"));

/** Same size as the form, so the footer doesn't jump when it loads. */
function NewsletterPlaceholder() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-2.5" aria-hidden="true">
      <div>
        <p className="text-sm font-semibold text-fg">{t("newsletter.title")}</p>
        <p className="mt-0.5 text-xs text-fg-muted">{t("newsletter.description")}</p>
      </div>
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-8 rounded-lg" />
    </div>
  );
}

/**
 * Footer newsletter sign-up (double opt-in). The form is a separate chunk that loads right after
 * start-up, keeping the first download small.
 */
export function NewsletterSignup() {
  return (
    <Suspense fallback={<NewsletterPlaceholder />}>
      <NewsletterForm />
    </Suspense>
  );
}
