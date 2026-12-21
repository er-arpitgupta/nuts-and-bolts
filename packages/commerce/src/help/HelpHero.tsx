import { Link } from "react-router";
import { Search, X } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Input } from "@nb/ui";
import { topicHref, topicKey, useHelpConfig } from "./config";

export function HelpHero({
  query,
  onQueryChange,
  onTopic,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  onTopic: (id: string) => void;
}) {
  const { t } = useI18n();
  const { topics, popular } = useHelpConfig();
  const popularTopics = topics.filter((topic) => popular.includes(topic.id));
  return (
    <section className="relative mb-10 overflow-hidden rounded-3xl border border-border bg-linear-to-br from-primary-soft via-surface to-accent-soft px-5 py-10 text-center sm:px-10 sm:py-14">
      <div
        className="pointer-events-none absolute -end-20 -top-24 size-72 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -start-16 -bottom-24 size-64 rounded-full bg-accent/15 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-2xl animate-fade-up">
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">
          {t("help.hero.eyebrow")}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
          {t("help.hero.title")}
        </h1>
        <p className="mt-3 text-fg-muted sm:text-lg">{t("help.hero.subtitle")}</p>
        <div role="search" className="mx-auto mt-7 max-w-xl">
          <Input
            type="search"
            inputSize="lg"
            aria-label={t("help.search.label")}
            placeholder={t("help.search.placeholder")}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.preventDefault();
                onQueryChange("");
              }
            }}
            startAdornment={<Search aria-hidden="true" />}
            endAdornment={
              query ? (
                <button
                  type="button"
                  onClick={() => onQueryChange("")}
                  aria-label={t("help.search.clear")}
                  className="grid size-9 cursor-pointer place-items-center rounded-lg text-fg-subtle hover:bg-surface-2 hover:text-fg"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null
            }
            className="rounded-xl shadow-raised [&_input]:rounded-xl [&_input::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="text-fg-subtle">{t("help.popular")}</span>
          {popularTopics.map(({ id, icon: Icon }) => {
            return (
              <Link
                key={id}
                to={topicHref(id)}
                preventScrollReset
                onClick={() => onTopic(id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/80 px-3 py-1 font-medium text-fg-muted shadow-xs transition-colors hover:border-primary/40 hover:text-fg"
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {t(topicKey(id, "title"))}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
