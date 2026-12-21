import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, EmptyState, PageContainer, buttonVariants } from "@nb/ui";
import NotFoundPage from "./NotFoundPage";

/** Route error boundary: 404 responses show the not-found page, anything else a recovery screen. */
export default function RouteErrorPage() {
  const error = useRouteError();
  const { t } = useI18n();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);

  return (
    <PageContainer className="max-w-2xl py-16">
      <EmptyState
        titleAs="h1"
        tone="error"
        icon={<AlertTriangle />}
        title={t("errors.crashTitle")}
        description={t("errors.crashBody")}
        action={
          <>
            <Button
              onClick={() => window.location.reload()}
              icon={<RotateCcw aria-hidden="true" />}
            >
              {t("errors.reload")}
            </Button>
            <Link to="/" reloadDocument className={buttonVariants({ variant: "secondary" })}>
              {t("errors.goHome")}
            </Link>
          </>
        }
      />
      {import.meta.env.DEV && (
        <details className="mt-6 rounded-xl border border-border bg-surface p-4 text-sm">
          <summary className="cursor-pointer font-medium">{t("errors.details")}</summary>
          <pre className="mt-3 overflow-x-auto text-xs whitespace-pre-wrap text-fg-muted">
            {message}
          </pre>
        </details>
      )}
    </PageContainer>
  );
}
