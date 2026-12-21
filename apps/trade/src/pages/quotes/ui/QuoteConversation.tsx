import { useState } from "react";
import { FilePlus2, MessageSquare, Send, Tag } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Textarea,
  Timeline,
  toast,
} from "@nb/ui";
import { addQuoteMessage, type Quote } from "@/entities/quote";
import type { User } from "@/entities/user";

const MESSAGE_MAX = 1000;

/** Quote history (request, messages, response) with a message composer while the quote is open. */
export function QuoteConversation({
  quote,
  user,
  open,
}: {
  quote: Quote;
  user: User;
  open: boolean;
}) {
  const { t, formatDateTime } = useI18n();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const items = [
    {
      id: "requested",
      at: quote.createdAt,
      title: t("quotes.chat.requested", { name: quote.buyerName }),
      icon: <FilePlus2 />,
      tone: "warning" as const,
    },
    ...quote.messages.map((message, index) => ({
      id: `message-${index}`,
      at: message.at,
      title: (
        <span className="flex flex-wrap items-center gap-2">
          {message.author}
          <Badge tone={message.role === "seller" ? "primary" : "neutral"}>
            {message.role === "seller" ? t("quotes.chat.seller") : t("quotes.chat.buyer")}
          </Badge>
        </span>
      ),
      body: (
        <p className="rounded-xl rounded-ss-sm bg-surface-2 px-3.5 py-2.5 whitespace-pre-line text-fg">
          {message.text}
        </p>
      ),
      icon: <MessageSquare />,
      tone: message.role === "seller" ? ("primary" as const) : ("neutral" as const),
    })),
    ...(quote.respondedAt && quote.respondedBy
      ? [
          {
            id: "responded",
            at: quote.respondedAt,
            title: t("quotes.chat.responded", { name: quote.respondedBy }),
            icon: <Tag />,
            tone: "success" as const,
          },
        ]
      : []),
  ]
    .sort((a, b) => a.at.localeCompare(b.at))
    .map(({ at, ...item }) => ({ ...item, meta: <time dateTime={at}>{formatDateTime(at)}</time> }));

  const send = () => {
    const result = addQuoteMessage(user, quote.id, text);
    if (!result.ok) {
      setError(t(result.error));
      return;
    }
    setText("");
    setError(null);
    toast.success(t("quotes.chat.sent"));
  };

  return (
    <Card>
      <CardHeader title={t("quotes.chat.title")} />
      <CardBody className="flex flex-col gap-6">
        {quote.messages.length === 0 && (
          <p className="text-sm text-fg-muted">{t("quotes.chat.empty")}</p>
        )}
        <Timeline items={items} />
        {open && (
          <form
            noValidate
            className="flex flex-col gap-3 border-t border-border pt-5"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <Field label={t("quotes.chat.label")} error={error}>
              <Textarea
                value={text}
                rows={3}
                maxLength={MESSAGE_MAX}
                placeholder={t("quotes.chat.placeholder")}
                onChange={(event) => {
                  setText(event.target.value);
                  setError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                    event.preventDefault();
                    send();
                  }
                }}
              />
            </Field>
            <Button
              type="submit"
              variant="secondary"
              className="self-end"
              icon={<Send aria-hidden="true" />}
              disabled={!text.trim()}
            >
              {t("quotes.chat.send")}
            </Button>
          </form>
        )}
      </CardBody>
    </Card>
  );
}
