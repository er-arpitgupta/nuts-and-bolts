import type { Message } from "@nb/platform/i18n";

/** Product questions and answers (owner: discovery). */
export default {
  "qa.count": { zero: "No questions yet", one: "{count} question", other: "{count} questions" },
  "qa.q": "Q:",
  "qa.a": "A:",
  "qa.askedBy": "Asked by {name} on {date}",
  "qa.pendingNotice": "Your question “{question}” will be published once it has been answered.",
  "qa.empty.title": "No questions yet",
  "qa.empty.body": "Have a question about this product? Ask our team and other customers.",
  "qa.signInToAnswer": "<login>Sign in</login> to answer questions from other shoppers.",
  "qa.ask.cta": "Ask a question",
  "qa.ask.title": "Ask a question",
  "qa.ask.question": "Your question",
  "qa.ask.placeholder": "For example: is it waterproof?",
  "qa.ask.hint":
    "Our team and other customers can answer. We publish questions once they're answered.",
  "qa.ask.tooShort": "Ask in at least {count} characters.",
  "qa.ask.name": "Display name",
  "qa.ask.submit": "Submit question",
  "qa.ask.thanks": "Thanks! We'll publish your question together with an answer soon.",
  "qa.answer.cta": "Answer",
  "qa.answer.ctaNamed": "Answer the question: {question}",
  "qa.answer.label": "Your answer",
  "qa.answer.submit": "Post answer",
  "qa.answer.tooShort": "Answer in at least {count} characters.",
  "qa.answer.posted": "Thanks for answering!",
} satisfies Record<`qa.${string}`, Message>;
