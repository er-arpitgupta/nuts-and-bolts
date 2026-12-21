import { useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useI18n, type TranslationValues } from "@nb/platform/i18n";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { PageContainer } from "@nb/ui";
import { HelpConfigProvider, questionKey, type HelpConfig } from "./config";
import { ContactCta } from "./ContactCta";
import { HelpHero } from "./HelpHero";
import { searchHelp, stripTags, type HelpEntry } from "./search";
import { SearchResults } from "./SearchResults";
import { TopicFaq } from "./TopicFaq";
import { TopicNav } from "./TopicNav";

/**
 * Help centre page: hero search, topic navigation (`?topic=`), the topic's FAQ (deep links open a
 * question by `#anchor`), search results with highlighting, FAQPage JSON-LD and a contact CTA.
 * `config` should be a module constant and `values` memoised (they feed the search index).
 */
export function HelpCenter({
  config,
  values,
}: {
  config: HelpConfig;
  /** Placeholders available to every answer (e.g. `{threshold}`). */
  values?: TranslationValues;
}) {
  const { t } = useI18n();
  const schema = useMemo(() => {
    const ids = config.topics.map((topic) => topic.id);
    return { topic: param.enum(ids, ids[0] ?? "") };
  }, [config]);
  const [{ topic: topicId }] = useUrlState(schema);
  const { hash } = useLocation();
  const [query, setQuery] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const topic = config.topics.find((item) => item.id === topicId) ?? config.topics[0];

  const entries = useMemo<HelpEntry[]>(
    () =>
      config.topics.flatMap((item) =>
        item.questions.map((question) => ({
          topicId: item.id,
          questionId: question,
          question: t(questionKey(item.id, question, "q")),
          answer: t(questionKey(item.id, question, "a"), values),
        }))
      ),
    [config, t, values]
  );
  const results = useMemo(() => searchHelp(entries, query), [entries, query]);
  const searching = query.trim().length > 0;

  const faqJsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: entries
        .filter((entry) => entry.topicId === topic?.id)
        .map((entry) => ({
          "@type": "Question",
          name: entry.question,
          acceptedAnswer: { "@type": "Answer", text: stripTags(entry.answer) },
        })),
    }),
    [entries, topic?.id]
  );
  usePageMeta({
    title: t("help.title"),
    description: t("help.metaDescription"),
    canonicalPath: "/help",
    jsonLd: faqJsonLd,
  });

  const onSelectTopic = (_id: string, source: "cards" | "sidebar") => {
    setQuery("");
    if (source === "cards") {
      requestAnimationFrame(() => {
        headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        headingRef.current?.focus({ preventScroll: true });
      });
    }
  };

  return (
    <HelpConfigProvider value={config}>
      <PageContainer>
        <HelpHero query={query} onQueryChange={setQuery} onTopic={() => setQuery("")} />

        <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
          <TopicNav active={searching ? null : (topic?.id ?? null)} onSelect={onSelectTopic} />
          <div className="min-w-0 scroll-mt-32">
            <p className="sr-only" aria-live="polite">
              {searching
                ? t("help.search.results", { count: results.length, query: query.trim() })
                : ""}
            </p>
            {searching ? (
              <section aria-labelledby="help-results-title">
                <h2 id="help-results-title" className="mb-4 text-lg font-semibold text-fg">
                  {t("help.search.results", { count: results.length, query: query.trim() })}
                </h2>
                <SearchResults query={query} results={results} onClear={() => setQuery("")} />
              </section>
            ) : (
              topic && (
                <TopicFaq
                  key={topic.id}
                  topic={topic}
                  values={values}
                  openAnchor={hash ? hash.slice(1) : null}
                  headingRef={headingRef}
                />
              )
            )}
          </div>
        </div>

        <ContactCta />
      </PageContainer>
    </HelpConfigProvider>
  );
}
