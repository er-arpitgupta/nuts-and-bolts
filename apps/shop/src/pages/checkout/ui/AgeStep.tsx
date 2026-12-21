import type { Ref } from "react";
import { ShieldAlert } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Alert, Field, Input } from "@nb/ui";
import { ADULT_AGE } from "@/entities/customer";
import { fieldId, type CheckoutDraft, type DraftErrors } from "../model/draft";
import { StepSection } from "./CheckoutParts";

/** Date of birth for age-restricted items (18+). */
export function AgeStep({
  draft,
  update,
  errors,
  titles,
  blocked,
  today,
  headingRef,
}: {
  draft: CheckoutDraft;
  update: (patch: Partial<CheckoutDraft>) => void;
  errors: DraftErrors;
  /** Names of the age-restricted products. */
  titles: string[];
  /** The account's birth date shows the customer is under age. */
  blocked: boolean;
  /** yyyy-mm-dd */
  today: string;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const { t, formatList } = useI18n();
  const error = errors.birthDate;
  return (
    <StepSection
      title={t("checkout.age.title")}
      description={t("checkout.age.description", { items: formatList(titles), age: ADULT_AGE })}
      headingRef={headingRef}
    >
      {blocked ? (
        <Alert tone="danger" title={t("checkout.age.under", { age: ADULT_AGE })}>
          {t("checkout.age.blocked", { age: ADULT_AGE })}
        </Alert>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="flex items-start gap-2 text-sm text-fg-muted">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            {t("checkout.age.hint")}
          </p>
          <Field
            id={fieldId("birthDate")}
            label={t("checkout.age.birthDate")}
            error={error ? t(error, { age: ADULT_AGE }) : undefined}
            required
            className="max-w-xs"
          >
            <Input
              type="date"
              autoComplete="bday"
              value={draft.birthDate}
              max={today}
              onChange={(event) => update({ birthDate: event.target.value })}
            />
          </Field>
        </div>
      )}
    </StepSection>
  );
}
