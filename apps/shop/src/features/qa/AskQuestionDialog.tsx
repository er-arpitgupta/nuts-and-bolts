import { useId, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input, Textarea } from "@nb/ui";
import { firstName } from "@nb/commerce/account";
import { useCurrentCustomer } from "@/entities/customer";
import type { RetailProduct } from "@/entities/product";
import { useReviewStore } from "@/entities/review";

const QUESTION_MIN = 10;
const QUESTION_MAX = 300;

/** "Ask a question" about a product; questions are published once the store has answered. */
export function AskQuestionDialog({
  product,
  open,
  onClose,
}: {
  product: Pick<RetailProduct, "id" | "title">;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const id = useId();
  const customer = useCurrentCustomer();
  const [text, setText] = useState("");
  const [name, setName] = useState(() => (customer ? firstName(customer.name) : ""));
  const [errors, setErrors] = useState<{ text?: string; name?: string }>({});
  const [done, setDone] = useState(false);

  const close = () => {
    onClose();
    if (done) {
      setText("");
      setDone(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    const value = text.trim();
    if (!value) next.text = t("validation.required");
    else if (value.length < QUESTION_MIN) next.text = t("qa.ask.tooShort", { count: QUESTION_MIN });
    else if (value.length > QUESTION_MAX) next.text = t("validation.tooLong");
    if (!name.trim()) next.name = t("validation.required");
    setErrors(next);
    if (next.text || next.name) {
      document.getElementById(next.text ? `${id}-text` : `${id}-name`)?.focus();
      return;
    }
    useReviewStore.getState().askQuestion({
      productId: product.id,
      customerId: customer?.id ?? null,
      name: name.trim(),
      text: value,
    });
    setDone(true);
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={t("qa.ask.title")}
      description={product.title}
      footer={
        done ? (
          <Button onClick={close}>{t("common.done")}</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={close}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form={`${id}-form`}>
              {t("qa.ask.submit")}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div
          className="flex animate-fade-up flex-col items-center gap-3 py-6 text-center"
          role="status"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-success-soft text-success">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </span>
          <p className="max-w-sm text-sm text-fg">{t("qa.ask.thanks")}</p>
        </div>
      ) : (
        <form id={`${id}-form`} onSubmit={submit} noValidate className="flex flex-col gap-4">
          <Field
            id={`${id}-text`}
            label={t("qa.ask.question")}
            hint={t("qa.ask.hint")}
            error={errors.text}
            required
          >
            <Textarea
              value={text}
              rows={3}
              maxLength={QUESTION_MAX + 50}
              placeholder={t("qa.ask.placeholder")}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>
          <Field id={`${id}-name`} label={t("qa.ask.name")} error={errors.name} required>
            <Input
              value={name}
              autoComplete="nickname"
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
        </form>
      )}
    </Dialog>
  );
}
