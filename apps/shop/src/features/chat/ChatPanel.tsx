import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Link } from "react-router";
import { ArrowRight, Bot, ExternalLink, Info, RotateCcw, SendHorizontal, X } from "lucide-react";
import { SUPPORT_PHONE } from "@nb/platform/config/env";
import { useIsDesktop } from "@nb/platform/hooks/useMediaQuery";
import { cn } from "@nb/platform/lib/cn";
import { Trans, useI18n, type TranslationValues } from "@nb/platform/i18n";
import { Button, Input } from "@nb/ui";
import { firstName } from "@nb/commerce/account";
import { findBranch } from "@nb/commerce/location";
import { SHOP_HELP_LINKS, buildHelpEntries, useHelpValues } from "@/entities/content";
import { useCurrentCustomer } from "@/entities/customer";
import { RETURN_WINDOW_DAYS, findOrder, lookupOrder, type Order } from "@/entities/order";
import { CHAT_PANEL_ID } from "./launcher";
import {
  QUICK_REPLIES,
  type BotContext,
  type ChatLink,
  type OrderInfo,
  type QuickReply,
} from "./model/bot";
import { useChatStore, type ChatMessage } from "./model/store";

const INPUT_MAX = 500;
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const orderInfo = (order: Order | null): OrderInfo | null =>
  order && {
    number: order.number,
    status: order.status,
    customerId: order.customerId,
    tracking: order.tracking,
    estimatedDelivery: order.fulfilment.estimatedDelivery,
    storeName: findBranch(order.fulfilment.storeId)?.name ?? null,
  };

const linkClass = "font-medium text-primary underline underline-offset-2";

function MessageLinks({
  links,
  onNavigate,
}: {
  links: readonly ChatLink[];
  onNavigate: () => void;
}) {
  const { t } = useI18n();
  return (
    <ul className="mt-2 flex flex-col gap-1.5">
      {links.map((link) => (
        <li key={`${link.key}-${link.to}`}>
          {link.external ? (
            <a
              href={link.to}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              {t(link.key, link.values)}
              <ExternalLink className="size-3.5" aria-hidden="true" />
              <span className="sr-only">{t("chat.newTab")}</span>
            </a>
          ) : (
            <Link
              to={link.to}
              onClick={onNavigate}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              {t(link.key, link.values)}
              <ArrowRight className="size-3.5 flip-rtl" aria-hidden="true" />
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

function Bubble({
  message,
  helpValues,
  tags,
  onNavigate,
}: {
  message: ChatMessage;
  helpValues: TranslationValues;
  tags: Record<string, (children: ReactNode) => ReactNode>;
  onNavigate: () => void;
}) {
  const { t } = useI18n();

  if (message.from === "user")
    return (
      <li className="flex animate-fade-up justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-ee-md bg-primary px-3.5 py-2 text-sm break-words text-primary-fg">
          <span className="sr-only">{t("chat.you")}: </span>
          {message.text}
        </p>
      </li>
    );

  if (message.from === "system")
    return (
      <li className="flex animate-fade-up justify-center">
        <div className="flex max-w-[92%] gap-2 rounded-xl border border-info/25 bg-info-soft px-3 py-2 text-xs text-fg">
          <Info className="mt-0.5 size-3.5 shrink-0 text-info" aria-hidden="true" />
          <div>
            <span className="sr-only">{t("chat.notice")}: </span>
            {t(message.key, message.values)}
            {message.links && <MessageLinks links={message.links} onNavigate={onNavigate} />}
          </div>
        </div>
      </li>
    );

  return (
    <li className="flex animate-fade-up items-end gap-2">
      <span
        className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-soft-fg"
        aria-hidden="true"
      >
        <Bot className="size-4" />
      </span>
      <div className="max-w-[85%] rounded-2xl rounded-es-md bg-surface-2 px-3.5 py-2.5 text-sm text-fg">
        <span className="sr-only">{t("chat.bot")}: </span>
        {message.title && <p className="mb-1 font-semibold">{t(message.title)}</p>}
        <p className="text-fg">
          {message.kind === "faq" ? (
            <Trans k={message.key} values={helpValues} tags={tags} />
          ) : (
            t(message.key, message.values)
          )}
        </p>
        {message.links && <MessageLinks links={message.links} onNavigate={onNavigate} />}
      </div>
    </li>
  );
}

/**
 * The assistant's conversation: a non-modal panel on large screens and a full-screen dialog on
 * phones (focus stays inside). Escape closes it; the conversation is kept on the device.
 */
export default function ChatPanel({ lifted, onClose }: { lifted: boolean; onClose: () => void }) {
  const { t, formatDate } = useI18n();
  const desktop = useIsDesktop();
  const customer = useCurrentCustomer();
  const messages = useChatStore((state) => state.messages);
  const typing = useChatStore((state) => state.typing);
  const helpValues = useHelpValues();
  const [draft, setDraft] = useState("");
  const [cleared, setCleared] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const name = customer ? firstName(customer.name) : null;

  const entries = useMemo(() => buildHelpEntries(t, helpValues), [t, helpValues]);
  const context = useMemo<BotContext>(
    () => ({
      entries,
      findOrder: (number, email) => orderInfo(lookupOrder(number, email)),
      findOwnOrder: (number) => {
        const order = findOrder(number);
        return order && customer && order.customerId === customer.id ? orderInfo(order) : null;
      },
      customerId: customer?.id ?? null,
      phone: SUPPORT_PHONE,
      returnDays: RETURN_WINDOW_DAYS,
      formatDate: (iso) => formatDate(iso),
    }),
    [entries, customer, formatDate]
  );

  useEffect(() => {
    useChatStore.getState().start(name);
  }, [name]);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    log.scrollTo?.({ top: log.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages.length, typing]);

  const navigate = useCallback(() => {
    if (!desktop) onClose();
  }, [desktop, onClose]);
  const tags = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(SHOP_HELP_LINKS).map(([tag, to]) => [
          tag,
          (children: ReactNode) => (
            <Link to={to} onClick={navigate} className={linkClass}>
              {children}
            </Link>
          ),
        ])
      ),
    [navigate]
  );

  const send = (message: string) => {
    const text = message.trim().slice(0, INPUT_MAX);
    if (!text) return;
    setCleared(false);
    useChatStore.getState().send({ kind: "text", text }, text, context);
  };

  const quick = (id: QuickReply) => {
    setCleared(false);
    useChatStore.getState().send({ kind: "quick", id }, t(`chat.quick.${id}`), context);
    inputRef.current?.focus({ preventScroll: true });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(draft);
    setDraft("");
    // The send button is disabled once the draft is empty: keep focus in the input, not <body>.
    inputRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    // Full-screen on phones: keep Tab inside the panel.
    if (event.key !== "Tab" || desktop || !panelRef.current) return;
    const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  const last = messages.at(-1);
  const showQuickReplies =
    !typing && last !== undefined && last.from !== "user" && last.quickReplies;

  return (
    // The panel handles Escape (close) and, on phones, keeps Tab inside.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      id={CHAT_PANEL_ID}
      ref={panelRef}
      role="dialog"
      aria-modal={desktop ? undefined : true}
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      className={cn(
        "fixed inset-0 z-50 flex animate-scale-in flex-col overflow-hidden bg-surface text-fg shadow-pop md:inset-auto md:end-6 md:h-[min(36rem,calc(100dvh-8rem))] md:w-[24rem] md:origin-bottom-right md:rounded-2xl md:border md:border-border rtl:md:origin-bottom-left print:hidden",
        lifted ? "md:bottom-44" : "md:bottom-24"
      )}
    >
      <header className="flex items-center gap-3 bg-primary px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-primary-fg">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-fg/15"
          aria-hidden="true"
        >
          <Bot className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="truncate text-base font-semibold">
            {t("chat.title")}
          </h2>
          <p className="truncate text-xs opacity-90">{t("chat.status")}</p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("chat.clear")}
          title={t("chat.clear")}
          onClick={() => {
            useChatStore.getState().clear(name);
            setCleared(true);
            inputRef.current?.focus({ preventScroll: true });
          }}
          className="text-primary-fg hover:bg-primary-fg/15 hover:text-primary-fg"
        >
          <RotateCcw aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("chat.close")}
          title={t("chat.close")}
          onClick={onClose}
          className="text-primary-fg hover:bg-primary-fg/15 hover:text-primary-fg"
        >
          <X aria-hidden="true" />
        </Button>
      </header>

      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label={t("chat.log")}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
      >
        <ol className="flex flex-col gap-3">
          {messages.map((message) => (
            <Bubble
              key={message.id}
              message={message}
              helpValues={helpValues}
              tags={tags}
              onNavigate={navigate}
            />
          ))}
        </ol>
      </div>

      <div role="status" className="px-4 empty:hidden">
        {typing && (
          <p className="flex items-center gap-2 pb-2 text-xs text-fg-muted">
            <span className="flex gap-1" aria-hidden="true">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="size-1.5 animate-bounce rounded-full bg-fg-subtle"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </span>
            {t("chat.typing")}
          </p>
        )}
        {cleared && <span className="sr-only">{t("chat.cleared")}</span>}
      </div>

      {showQuickReplies && (
        <div
          role="group"
          aria-label={t("chat.quick.label")}
          className="scrollbar-none flex gap-2 overflow-x-auto px-4 pb-3"
        >
          {QUICK_REPLIES.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => quick(id)}
              className="shrink-0 cursor-pointer rounded-full border border-primary/40 bg-surface px-3 py-1.5 text-sm font-medium whitespace-nowrap text-primary transition-colors hover:bg-primary-soft"
            >
              {t(`chat.quick.${id}`)}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <Input
          ref={inputRef}
          aria-label={t("chat.inputLabel")}
          placeholder={t("chat.placeholder")}
          value={draft}
          maxLength={INPUT_MAX}
          autoComplete="off"
          enterKeyHint="send"
          onChange={(event) => setDraft(event.target.value)}
          className="flex-1"
        />
        <Button type="submit" size="icon" aria-label={t("chat.send")} disabled={!draft.trim()}>
          <SendHorizontal className="flip-rtl" aria-hidden="true" />
        </Button>
      </form>
    </section>
  );
}
