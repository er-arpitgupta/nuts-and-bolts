import { useState } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, Dialog, Switch } from "@nb/ui";
import {
  CONSENT_CATEGORIES,
  useConsentStore,
  type ConsentChoices,
  type ConsentMethod,
  type ConsentRecord,
} from "@/entities/consent";
import { useConsentLogStore } from "@/entities/consent/model/log";

const currentChoices = (): ConsentChoices => {
  const { analytics, marketing, personalization } = useConsentStore.getState();
  return { analytics, marketing, personalization };
};

/** The visitor's latest own decision (the demo seed adds synthetic ones for the back office). */
function lastDecision(records: readonly ConsentRecord[]): ConsentRecord | undefined {
  for (let index = records.length - 1; index >= 0; index -= 1)
    if (!records[index]!.synthetic) return records[index];
  return undefined;
}

/**
 * Per-category consent choices with what each category is for and what it stores. Opened from the
 * cookie banner; pre-filled with the visitor's current choices.
 */
export default function ConsentDialog({
  open,
  onClose,
  onDecide,
}: {
  open: boolean;
  onClose: () => void;
  onDecide: (method: ConsentMethod, choices?: ConsentChoices) => void;
}) {
  const { t, formatDate } = useI18n();
  const [choices, setChoices] = useState(currentChoices);
  const [previousOpen, setPreviousOpen] = useState(open);
  const saved = useConsentLogStore((state) => lastDecision(state.records));
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) setChoices(currentChoices());
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t("consent.dialogTitle")}
      description={t("consent.dialogBody")}
      footer={
        <>
          <Button variant="secondary" onClick={() => onDecide("reject_all")}>
            {t("consent.rejectAll")}
          </Button>
          <Button variant="secondary" onClick={() => onDecide("accept_all")}>
            {t("consent.acceptAll")}
          </Button>
          <Button onClick={() => onDecide("custom", choices)}>{t("consent.save")}</Button>
        </>
      }
    >
      <ul className="flex flex-col gap-3">
        {CONSENT_CATEGORIES.map((category) => {
          const id = category.id;
          const checked = id === "necessary" ? true : choices[id];
          return (
            <li key={id} className="rounded-xl border border-border bg-surface-2/40 p-4">
              <Switch
                checked={checked}
                disabled={category.required}
                onCheckedChange={(value) =>
                  id !== "necessary" && setChoices((current) => ({ ...current, [id]: value }))
                }
                label={
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {t(`consent.category.${id}.title`)}
                    {category.required && <Badge tone="success">{t("consent.alwaysOn")}</Badge>}
                  </span>
                }
                description={t(`consent.category.${id}.description`)}
              />
              <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-[8rem_1fr]">
                <dt className="font-medium text-fg-muted">{t("consent.purposes")}</dt>
                <dd className="text-fg">{t(`consent.category.${id}.purposes`)}</dd>
                <dt className="font-medium text-fg-muted">{t("consent.storage")}</dt>
                <dd className="flex flex-wrap gap-1">
                  {category.storage.map((name) => (
                    <code
                      key={name}
                      className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[0.6875rem] text-fg"
                    >
                      {name}
                    </code>
                  ))}
                </dd>
              </dl>
            </li>
          );
        })}
      </ul>
      {saved && (
        <p className="mt-4 text-xs text-fg-muted">
          {t("consent.lastSaved", {
            date: formatDate(saved.at),
            version: saved.policyVersion,
          })}
        </p>
      )}
    </Dialog>
  );
}
