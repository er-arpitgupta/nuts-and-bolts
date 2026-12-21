import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { topicHref as href, topicKey, useHelpConfig } from "./config";

/** Topic list: a sticky sidebar on large screens, a grid of cards on small ones. */
export function TopicNav({
  active,
  onSelect,
}: {
  active: string | null;
  onSelect: (id: string, source: "cards" | "sidebar") => void;
}) {
  const { t } = useI18n();
  const { topics } = useHelpConfig();
  return (
    <>
      <nav aria-label={t("help.topics.label")} className="lg:hidden">
        <h2 className="mb-3 text-sm font-semibold text-fg">{t("help.topics.browse")}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {topics.map((topic) => {
            const Icon = topic.icon;
            const current = topic.id === active;
            return (
              <li key={topic.id}>
                <Link
                  to={href(topic.id)}
                  preventScrollReset
                  aria-current={current ? "true" : undefined}
                  onClick={() => onSelect(topic.id, "cards")}
                  className={cn(
                    "flex h-full flex-col gap-2 rounded-2xl border bg-surface p-3.5 shadow-card transition-[border-color,box-shadow] hover:shadow-raised",
                    current ? "border-primary ring-2 ring-primary/20" : "border-border"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 place-items-center rounded-xl",
                      current
                        ? "bg-primary text-primary-fg"
                        : "bg-primary-soft text-primary-soft-fg"
                    )}
                    aria-hidden="true"
                  >
                    <Icon className="size-4.5" />
                  </span>
                  <span className="text-sm leading-snug font-semibold text-fg">
                    {t(topicKey(topic.id, "title"))}
                  </span>
                  <span className="text-xs text-fg-subtle">
                    {t("help.topics.questions", { count: topic.questions.length })}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label={t("help.topics.label")} className="hidden lg:block">
        <div className="sticky top-32">
          <h2 className="mb-2 px-3 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
            {t("help.topics.label")}
          </h2>
          <ul className="flex flex-col gap-0.5">
            {topics.map((topic) => {
              const Icon = topic.icon;
              const current = topic.id === active;
              return (
                <li key={topic.id}>
                  <Link
                    to={href(topic.id)}
                    preventScrollReset
                    aria-current={current ? "true" : undefined}
                    onClick={() => onSelect(topic.id, "sidebar")}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      current
                        ? "bg-primary-soft text-primary-soft-fg"
                        : "text-fg-muted hover:bg-surface-2 hover:text-fg"
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1">{t(topicKey(topic.id, "title"))}</span>
                    <ChevronRight
                      className={cn(
                        "size-4 shrink-0 flip-rtl transition-opacity",
                        current ? "opacity-100" : "opacity-0 group-hover:opacity-60"
                      )}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </>
  );
}
