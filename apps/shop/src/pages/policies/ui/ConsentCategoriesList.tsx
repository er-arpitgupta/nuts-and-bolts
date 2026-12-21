import { Cookie } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button } from "@nb/ui";
import { CONSENT_CATEGORIES, useConsentStore } from "@/entities/consent";

/** The consent categories with their purposes, storage and the visitor's current choice. */
export function ConsentCategoriesList() {
  const { t } = useI18n();
  const consent = useConsentStore();
  const decided = consent.decidedAt !== null;
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
      {CONSENT_CATEGORIES.map((category) => {
        const allowed = category.id === "necessary" || consent[category.id];
        return (
          <li key={category.id} className="rounded-xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-fg">
                {t(`consent.category.${category.id}.title`)}
              </h3>
              {category.required ? (
                <Badge tone="success">{t("policies.consent.alwaysOn")}</Badge>
              ) : !decided ? (
                <Badge>{t("policies.consent.undecided")}</Badge>
              ) : allowed ? (
                <Badge tone="success" dot>
                  {t("policies.consent.allowed")}
                </Badge>
              ) : (
                <Badge dot>{t("policies.consent.notAllowed")}</Badge>
              )}
            </div>
            <p className="mt-1.5 text-sm text-fg-muted">
              {t(`consent.category.${category.id}.description`)}
            </p>
            <p className="mt-2 text-xs text-fg-muted">
              <span className="font-medium text-fg">{t("consent.purposes")}: </span>
              {t(`consent.category.${category.id}.purposes`)}
            </p>
            <p className="mt-2 text-xs font-medium text-fg">{t("policies.consent.storage")}</p>
            <ul className="mt-1 flex flex-wrap gap-1">
              {category.storage.map((name) => (
                <li key={name}>
                  <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.6875rem] text-fg">
                    {name}
                  </code>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}

/** Re-opens the cookie banner, where every choice can be changed. */
export function CookieSettingsButton() {
  const { t } = useI18n();
  return (
    <Button
      variant="secondary"
      className="mt-4 print:hidden"
      icon={<Cookie aria-hidden="true" />}
      onClick={() => useConsentStore.getState().reset()}
    >
      {t("shell.footer.cookieSettings")}
    </Button>
  );
}
