import { Fragment, type ReactNode } from "react";
import { useI18n } from "./useI18n";
import type { MessageKey, TranslationValues } from "./types";

type TagRenderer = (children: ReactNode) => ReactNode;

/**
 * Renders a message that contains markup tags, so translators can move links and emphasis:
 * message "Please <login>sign in</login> to see prices" with
 * `<Trans k="catalog.signInForPrices" tags={{ login: (c) => <Link to="/login">{c}</Link> }} />`.
 * Tags cannot be nested.
 */
export function Trans({
  k,
  values,
  tags = {},
}: {
  k: MessageKey;
  values?: TranslationValues;
  tags?: Record<string, TagRenderer>;
}) {
  const { t } = useI18n();
  const text = t(k, values);
  const parts: ReactNode[] = [];
  const pattern = /<(\w+)>(.*?)<\/\1>/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const [whole, tag, inner] = match;
    if (match.index > last) parts.push(text.slice(last, match.index));
    const render = tags[tag!];
    parts.push(render ? render(inner) : inner);
    last = match.index + whole.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>{part}</Fragment>
      ))}
    </>
  );
}
