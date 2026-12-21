export interface HelpEntry {
  topicId: string;
  questionId: string;
  question: string;
  /** Answer text; may contain `<tag>…</tag>` link markup. */
  answer: string;
}

const TAG_PATTERN = /<(\w+)>(.*?)<\/\1>/g;

/** "See <lists>your lists</lists>" → "See your lists". */
export const stripTags = (text: string) => text.replace(TAG_PATTERN, "$2");

/** Lower-case and without accents, so "Resume" finds "Résumé". */
const normalizeText = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const searchTerms = (query: string) => normalizeText(query).trim().split(/\s+/).filter(Boolean);

/**
 * Questions whose question or answer contains every term of the query. Matches in the question
 * rank higher; ties keep the help-center order. An empty query returns nothing.
 */
export function searchHelp<T extends HelpEntry>(entries: readonly T[], query: string): T[] {
  const terms = searchTerms(query);
  if (!terms.length) return [];
  return entries
    .map((entry, index) => {
      const question = normalizeText(entry.question);
      const answer = normalizeText(stripTags(entry.answer));
      let score = 0;
      for (const term of terms) {
        const inQuestion = question.includes(term);
        const inAnswer = answer.includes(term);
        if (!inQuestion && !inAnswer) return null;
        score += (inQuestion ? 3 : 0) + (inAnswer ? 1 : 0);
      }
      return { entry, index, score };
    })
    .filter((match): match is { entry: T; index: number; score: number } => match !== null)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((match) => match.entry);
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Splits text into matching / non-matching parts for highlighting (case-insensitive). */
export function highlightParts(
  text: string,
  terms: readonly string[]
): Array<{ text: string; match: boolean }> {
  const usable = [...new Set(terms.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!usable.length || !text) return text ? [{ text, match: false }] : [];
  const pattern = new RegExp(`(${usable.map(escapeRegExp).join("|")})`, "giu");
  return text
    .split(pattern)
    .map((part, index) => ({ text: part, match: index % 2 === 1 }))
    .filter((part) => part.text.length > 0);
}
