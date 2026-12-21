import { useId, useState, type FormEvent } from "react";
import { ShieldAlert } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { toDateInputValue } from "@nb/platform/lib/date";
import { Button, Dialog, Field, Input } from "@nb/ui";
import { ADULT_AGE } from "@/entities/customer";
import { checkBirthDate, type BirthDateProblem } from "./model/age-gate";
import { useAgeConfirmation } from "./model/session";

const PROBLEM_KEY = {
  required: "validation.required",
  invalid: "validation.date",
  underage: "product.ageGate.underage",
} as const satisfies Record<BirthDateProblem, string>;

/** "Confirm your age" dialog for 18+ products; a valid adult birth date confirms it for the visit. */
export function AgeGateDialog({
  open,
  onClose,
  onConfirmed,
}: {
  open: boolean;
  onClose: () => void;
  onConfirmed: () => void;
}) {
  const { t } = useI18n();
  const formId = useId();
  const [value, setValue] = useState("");
  const [problem, setProblem] = useState<BirthDateProblem | null>(null);
  const [today] = useState(() => new Date());

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = checkBirthDate(value, today);
    setProblem(next);
    if (next) return;
    useAgeConfirmation.getState().confirm();
    onConfirmed();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={t("product.ageGate.title")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {t("product.ageGate.confirm")}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-xl bg-warning-soft p-3 text-sm text-fg">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          <p>{t("product.ageGate.body", { age: ADULT_AGE })}</p>
        </div>
        <Field
          label={t("product.ageGate.birthDate")}
          required
          error={
            problem
              ? problem === "underage"
                ? t(PROBLEM_KEY.underage, { age: ADULT_AGE })
                : t(PROBLEM_KEY[problem])
              : undefined
          }
          hint={t("product.ageGate.note")}
        >
          <Input
            type="date"
            value={value}
            max={toDateInputValue(today)}
            min="1900-01-01"
            autoComplete="bday"
            onChange={(event) => {
              setValue(event.target.value);
              setProblem(null);
            }}
          />
        </Field>
      </form>
    </Dialog>
  );
}
