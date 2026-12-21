import { createContext, useContext } from "react";
import type { LucideIcon } from "lucide-react";
import type { MessageKey } from "@nb/platform/i18n";

/**
 * One help-centre topic. Its text lives in the storefront's strings:
 * `help.topic.<id>.title|description` and `help.faq.<id>.<question>.q|a`.
 */
export interface HelpTopic {
  id: string;
  icon: LucideIcon;
  questions: readonly string[];
}

/** A storefront's help centre: its topics, the "popular" chips and the links answers may use. */
export interface HelpConfig {
  topics: readonly HelpTopic[];
  /** Topic ids shown as chips under the search box. */
  popular: readonly string[];
  /** Internal links available to answers as `<tag>text</tag>`. */
  links: Readonly<Record<string, string>>;
}

export const topicKey = (topic: string, part: "title" | "description") =>
  `help.topic.${topic}.${part}` as MessageKey;

export const questionKey = (topic: string, question: string, part: "q" | "a") =>
  `help.faq.${topic}.${question}.${part}` as MessageKey;

/** Element id of a question, usable as a deep link (`/help?topic=orders#orders-track`). */
export const questionAnchor = (topic: string, question: string) => `${topic}-${question}`;

export const topicHref = (topic: string) => `/help?topic=${topic}`;

const HelpConfigContext = createContext<HelpConfig>({ topics: [], popular: [], links: {} });

export const HelpConfigProvider = HelpConfigContext.Provider;

export const useHelpConfig = () => useContext(HelpConfigContext);
