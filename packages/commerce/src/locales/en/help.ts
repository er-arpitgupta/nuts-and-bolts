import type { Message } from "@nb/platform/i18n";

/** Help centre chrome (search, topics, contact call-to-action). */
export default {
  "help.title": "Help center",
  "help.hero.eyebrow": "Help center",
  "help.hero.title": "How can we help?",
  "help.search.label": "Search the help center",
  "help.search.results": {
    zero: "No answers found for “{query}”",
    one: "{count} answer for “{query}”",
    other: "{count} answers for “{query}”",
  },
  "help.search.noResultsTitle": "No answers match your search",
  "help.search.noResultsBody": "Try other words, browse the topics, or contact our team.",
  "help.search.clear": "Clear search",
  "help.popular": "Popular topics:",
  "help.topics.label": "Help topics",
  "help.topics.questions": { one: "{count} question", other: "{count} questions" },
  "help.topics.browse": "Browse by topic",
  "help.inTopic": "In {topic}",
  "help.openInTopic": "Open in {topic}",
  "help.cta.title": "Still need help?",
  "help.cta.body":
    "Our customer support team is available Monday to Friday, 7 am to 7 pm Eastern time.",
  "help.cta.contact": "Contact us",
  "help.cta.call": "Call {phone}",
  "help.cta.email": "Email support",
} satisfies Record<`help.${string}`, Message>;
