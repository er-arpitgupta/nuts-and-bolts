import { Link } from "react-router";
import { ArrowRight, SearchX } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Accordion, Badge, Button, EmptyState, buttonVariants } from "@nb/ui";
import { questionAnchor, topicHref, topicKey } from "./config";
import type { HelpEntry } from "./search";
import { Highlight, HighlightedAnswer } from "./HelpText";

export function SearchResults({
  query,
  results,
  onClear,
}: {
  query: string;
  results: HelpEntry[];
  onClear: () => void;
}) {
  const { t } = useI18n();
  const terms = query.trim().split(/\s+/).filter(Boolean);

  if (!results.length) {
    return (
      <EmptyState
        compact
        icon={<SearchX />}
        title={t("help.search.noResultsTitle")}
        description={t("help.search.noResultsBody")}
        action={
          <>
            <Button variant="secondary" onClick={onClear}>
              {t("help.search.clear")}
            </Button>
            <Link to="/contact" className={buttonVariants({ variant: "primary" })}>
              {t("help.cta.contact")}
            </Link>
          </>
        }
      />
    );
  }

  return (
    <Accordion
      className="animate-fade-in shadow-card"
      items={results.map((entry, index) => {
        const { topicId } = entry;
        const topicTitle = t(topicKey(topicId, "title"));
        return {
          id: `search-${questionAnchor(topicId, entry.questionId)}`,
          defaultOpen: index < 3,
          title: (
            <span className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <span>
                <Highlight text={entry.question} terms={terms} />
              </span>
              <Badge className="font-normal">{t("help.inTopic", { topic: topicTitle })}</Badge>
            </span>
          ),
          content: (
            <div className="flex flex-col gap-3">
              <p>
                <HighlightedAnswer text={entry.answer} terms={terms} />
              </p>
              <Link
                to={`${topicHref(topicId)}#${questionAnchor(topicId, entry.questionId)}`}
                onClick={onClear}
                className="inline-flex w-max items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                {t("help.openInTopic", { topic: topicTitle })}
                <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
              </Link>
            </div>
          ),
        };
      })}
    />
  );
}
