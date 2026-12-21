import { useId, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";
import { MessageCircleQuestion, Store } from "lucide-react";
import { APP_NAME } from "@nb/platform/config/env";
import { Trans, useI18n } from "@nb/platform/i18n";
import { Alert, Badge, Button, EmptyState, Textarea, toast } from "@nb/ui";
import { firstName } from "@nb/commerce/account";
import { useCurrentCustomer } from "@/entities/customer";
import type { RetailProduct } from "@/entities/product";
import { useReviewStore, type ProductQuestion } from "@/entities/review";
import { AskQuestionDialog } from "./AskQuestionDialog";

const ANSWER_MIN = 5;

function AnswerForm({ question, onDone }: { question: ProductQuestion; onDone: () => void }) {
  const { t } = useI18n();
  const id = useId();
  const customer = useCurrentCustomer();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (value.length < ANSWER_MIN) {
      setError(value ? t("qa.answer.tooShort", { count: ANSWER_MIN }) : t("validation.required"));
      return;
    }
    useReviewStore.getState().answerQuestion(question.id, {
      text: value,
      by: "customer",
      name: customer ? firstName(customer.name) : t("reviews.anonymous"),
    });
    toast.success(t("qa.answer.posted"));
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="mt-3 flex flex-col gap-2">
      <label htmlFor={`${id}-answer`} className="text-sm font-medium text-fg">
        {t("qa.answer.label")}
      </label>
      <Textarea
        id={`${id}-answer`}
        value={text}
        rows={3}
        autoFocus
        onChange={(event) => {
          setText(event.target.value);
          setError(null);
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm">
          {t("qa.answer.submit")}
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone}>
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}

/** Published questions with their answers, "Ask a question", and answers from customers. */
export function ProductQuestions({ product }: { product: RetailProduct }) {
  const { t, formatDate } = useI18n();
  const location = useLocation();
  const customer = useCurrentCustomer();
  const all = useReviewStore((state) => state.questions);
  const [asking, setAsking] = useState(false);
  const [answering, setAnswering] = useState<string | null>(null);
  const questions = useMemo(
    () =>
      all
        .filter((question) => question.productId === product.id && question.status === "published")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [all, product.id]
  );
  const mine = customer
    ? all.filter(
        (question) =>
          question.productId === product.id &&
          question.customerId === customer.id &&
          question.status === "pending"
      )
    : [];
  const loginHref = `/login?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`;

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg-muted">{t("qa.count", { count: questions.length })}</p>
        <Button
          variant="secondary"
          onClick={() => setAsking(true)}
          icon={<MessageCircleQuestion aria-hidden="true" />}
        >
          {t("qa.ask.cta")}
        </Button>
      </div>

      {mine.map((question) => (
        <Alert key={question.id} tone="info">
          {t("qa.pendingNotice", { question: question.text })}
        </Alert>
      ))}

      {questions.length === 0 ? (
        <EmptyState
          compact
          icon={<MessageCircleQuestion />}
          title={t("qa.empty.title")}
          description={t("qa.empty.body")}
        />
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {questions.map((question) => (
            <li key={question.id} className="py-5 first:pt-0">
              <p className="font-semibold text-fg">
                <span className="me-2 text-primary" aria-hidden="true">
                  {t("qa.q")}
                </span>
                {question.text}
              </p>
              <p className="mt-1 text-xs text-fg-subtle">
                {t("qa.askedBy", {
                  name: question.name || t("reviews.anonymous"),
                  date: formatDate(question.createdAt, "medium"),
                })}
              </p>
              {question.answers.length > 0 && (
                <ul className="mt-3 flex flex-col gap-3 border-s-2 border-border ps-4">
                  {question.answers.map((answer) => (
                    <li key={answer.id} className="text-sm">
                      <p className="text-fg">
                        <span className="me-2 font-semibold text-primary" aria-hidden="true">
                          {t("qa.a")}
                        </span>
                        {answer.text}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-fg-subtle">
                        {answer.by === "store" ? (
                          <Badge tone="primary">
                            <Store aria-hidden="true" />
                            {APP_NAME}
                          </Badge>
                        ) : (
                          <span className="font-medium text-fg-muted">{answer.name}</span>
                        )}
                        <time dateTime={answer.createdAt}>
                          {formatDate(answer.createdAt, "medium")}
                        </time>
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {answering === question.id ? (
                <AnswerForm question={question} onDone={() => setAnswering(null)} />
              ) : customer ? (
                <Button
                  variant="link"
                  size="sm"
                  className="mt-2"
                  onClick={() => setAnswering(question.id)}
                  aria-label={t("qa.answer.ctaNamed", { question: question.text })}
                >
                  {t("qa.answer.cta")}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {!customer && questions.length > 0 && (
        <p className="text-sm text-fg-muted">
          <Trans
            k="qa.signInToAnswer"
            tags={{
              login: (children) => (
                <Link to={loginHref} className="font-medium text-primary hover:underline">
                  {children}
                </Link>
              ),
            }}
          />
        </p>
      )}

      <AskQuestionDialog product={product} open={asking} onClose={() => setAsking(false)} />
    </div>
  );
}
