import { lazy, Suspense, useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { MessageCircle, X } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useProductActivity } from "@nb/commerce/product";
import { useConsentStore } from "@/entities/consent";
import { CHAT_PANEL_ID, useChatLauncher } from "./launcher";

const loadPanel = () => import("./ChatPanel");
const ChatPanel = lazy(loadPanel);

/** Pages without the assistant: checkout (no distractions) and the back office. */
const HIDDEN_ON = ["/checkout", "/admin"];

/**
 * Floating chat launcher (above the mobile tab bar on phones, and above the compare tray when it
 * shows). The conversation panel is a separate chunk, loaded when the launcher is first hovered,
 * focused or opened.
 */
export function ChatWidget() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const open = useChatLauncher((state) => state.open);
  const unread = useChatLauncher((state) => state.unread);
  const setOpen = useChatLauncher((state) => state.setOpen);
  const compareOpen = useProductActivity((state) => state.compare.length > 0);
  const consentPending = useConsentStore((state) => state.decidedAt === null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);
  const hidden = HIDDEN_ON.some((path) => pathname.startsWith(path));

  useEffect(() => {
    if (hidden && open) setOpen(false);
  }, [hidden, open, setOpen]);

  // When the panel closes, focus returns to the launcher (instead of getting lost on <body>).
  useEffect(() => {
    if (wasOpen.current && !open && document.activeElement === document.body)
      launcherRef.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  if (hidden) return null;
  const lifted = compareOpen && !pathname.startsWith("/compare");

  return (
    <>
      {!consentPending && (
        <button
          ref={launcherRef}
          type="button"
          aria-expanded={open}
          aria-controls={open ? CHAT_PANEL_ID : undefined}
          aria-label={open ? t("chat.close") : unread ? t("chat.openUnread") : t("chat.open")}
          title={open ? t("chat.close") : t("chat.open")}
          onPointerEnter={() => void loadPanel()}
          onFocus={() => void loadPanel()}
          onClick={() => setOpen(!open)}
          className={cn(
            "fixed end-4 z-40 grid size-14 animate-scale-in cursor-pointer place-items-center rounded-full bg-primary text-primary-fg shadow-pop transition-[transform,bottom,background-color] duration-300 ease-(--ease-out-expo) hover:scale-105 hover:bg-primary-hover active:scale-95 md:end-6 print:hidden",
            lifted
              ? "bottom-[calc(9.5rem+env(safe-area-inset-bottom))] md:bottom-24"
              : "bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-6",
            open && "max-md:hidden"
          )}
        >
          {open ? (
            <X className="size-6" aria-hidden="true" />
          ) : (
            <MessageCircle className="size-6" aria-hidden="true" />
          )}
          {unread && !open && (
            <span
              className="absolute end-0.5 top-0.5 size-3.5 animate-pop rounded-full bg-accent ring-2 ring-surface"
              aria-hidden="true"
            />
          )}
        </button>
      )}
      {open && (
        <Suspense fallback={null}>
          <ChatPanel lifted={lifted} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
