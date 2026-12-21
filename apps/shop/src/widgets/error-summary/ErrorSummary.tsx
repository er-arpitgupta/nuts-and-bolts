import { useI18n } from "@nb/platform/i18n";
import { Alert } from "@nb/ui";

export interface ErrorSummaryItem {
  /** Id of the field to focus. */
  id: string;
  label: string;
  error: string;
}

/**
 * The form's errors above a long form, each linking to its field (WCAG 3.3.1). The page also
 * moves focus to the first invalid field when the form is submitted.
 */
export function ErrorSummary({
  items,
  className,
}: {
  items: readonly ErrorSummaryItem[];
  className?: string;
}) {
  const { t } = useI18n();
  if (!items.length) return null;
  return (
    <Alert
      tone="danger"
      title={t("validation.fixErrors", { count: items.length })}
      className={className ?? "mb-5"}
    >
      <ul className="mt-1 flex list-disc flex-col gap-0.5 ps-5">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(item.id)?.focus();
              }}
              className="font-medium text-danger underline underline-offset-2 hover:no-underline"
            >
              {t("checkout.errorItem", { field: item.label, error: item.error })}
            </a>
          </li>
        ))}
      </ul>
    </Alert>
  );
}
