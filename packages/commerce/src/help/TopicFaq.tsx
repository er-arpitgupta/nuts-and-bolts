import { useMemo, type ReactNode, type Ref } from "react";
import { Trans, useI18n, type TranslationValues } from "@nb/platform/i18n";
import { Accordion, Badge } from "@nb/ui";
import { questionAnchor, questionKey, topicKey, useHelpConfig, type HelpTopic } from "./config";
import { HelpLink } from "./HelpText";

/** Questions of one topic as an accordion; `openAnchor` opens a deep-linked question. */
export function TopicFaq({
  topic,
  values,
  openAnchor,
  headingRef,
}: {
  topic: HelpTopic;
  values?: TranslationValues;
  openAnchor: string | null;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const { t } = useI18n();
  const { links } = useHelpConfig();
  const tags = useMemo(
    () =>
      Object.fromEntries(
        Object.keys(links).map((tag) => [
          tag,
          (children: ReactNode) => <HelpLink tag={tag}>{children}</HelpLink>,
        ])
      ),
    [links]
  );
  const Icon = topic.icon;
  return (
    <section aria-labelledby="help-topic-title" className="animate-fade-in">
      <div className="mb-5 flex items-start gap-4">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-soft-fg"
          aria-hidden="true"
        >
          <Icon className="size-6" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="help-topic-title"
              ref={headingRef}
              tabIndex={-1}
              className="text-xl font-semibold tracking-tight text-fg focus:outline-none sm:text-2xl"
            >
              {t(topicKey(topic.id, "title"))}
            </h2>
            <Badge>{t("help.topics.questions", { count: topic.questions.length })}</Badge>
          </div>
          <p className="mt-1 text-sm text-fg-muted">{t(topicKey(topic.id, "description"))}</p>
        </div>
      </div>
      <Accordion
        className="shadow-card"
        items={topic.questions.map((question, index) => {
          const anchor = questionAnchor(topic.id, question);
          return {
            id: anchor,
            defaultOpen: openAnchor ? openAnchor === anchor : index === 0,
            title: <span className="min-w-0">{t(questionKey(topic.id, question, "q"))}</span>,
            content: (
              <p>
                <Trans k={questionKey(topic.id, question, "a")} values={values} tags={tags} />
              </p>
            ),
          };
        })}
      />
    </section>
  );
}
