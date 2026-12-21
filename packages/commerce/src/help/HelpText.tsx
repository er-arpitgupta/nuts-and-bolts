import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import { useHelpConfig } from "./config";
import { highlightParts } from "./search";

const linkClass = "font-medium text-primary underline-offset-4 hover:underline";

/** Renders a help link tag (`<lists>...</lists>`) as a router link. */
export function HelpLink({ tag, children }: { tag: string; children: ReactNode }) {
  const to = useHelpConfig().links[tag];
  if (!to) return <>{children}</>;
  return (
    <Link to={to} className={linkClass}>
      {children}
    </Link>
  );
}

/** Wraps the parts of `text` that match `terms` in <mark>. */
export function Highlight({ text, terms }: { text: string; terms: readonly string[] }) {
  return (
    <>
      {highlightParts(text, terms).map((part, index) =>
        part.match ? (
          <mark key={index} className="rounded-sm bg-warning-soft px-0.5 text-fg">
            {part.text}
          </mark>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        )
      )}
    </>
  );
}

/** Answer text with its link tags as links and the search terms highlighted (search results). */
export function HighlightedAnswer({ text, terms }: { text: string; terms: readonly string[] }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(/<(\w+)>(.*?)<\/\1>/g)) {
    const [whole, tag = "", inner = ""] = match;
    if (match.index > last)
      parts.push(<Highlight key={`t${last}`} text={text.slice(last, match.index)} terms={terms} />);
    parts.push(
      <HelpLink key={`l${match.index}`} tag={tag}>
        <Highlight text={inner} terms={terms} />
      </HelpLink>
    );
    last = match.index + whole.length;
  }
  if (last < text.length)
    parts.push(<Highlight key={`t${last}`} text={text.slice(last)} terms={terms} />);
  return <>{parts}</>;
}
