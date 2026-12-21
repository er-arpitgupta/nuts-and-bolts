import { useEffect, useRef, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Input } from "./Form";

/**
 * Search box for lists. It keeps its own text while typing and commits after a short pause (or
 * Enter), so the URL is not rewritten on every keystroke.
 */
export function SearchField({
  value,
  onChange,
  placeholder,
  label,
  className,
  delay = 300,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
  className?: string;
  delay?: number;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // A pending commit must not fire after the list is gone (it would rewrite the next page's URL).
  useEffect(() => () => clearTimeout(timer.current), []);
  if (value !== previousValue) {
    setPreviousValue(value);
    setDraft(value);
  }

  const schedule = (next: string) => {
    setDraft(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(next.trim()), delay);
  };

  return (
    <div role="search" aria-label={label} className={cn("w-full sm:max-w-xs", className)}>
      <Input
        type="search"
        aria-label={label}
        placeholder={placeholder ?? t("common.searchPlaceholder")}
        value={draft}
        onChange={(event) => schedule(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            clearTimeout(timer.current);
            onChange(draft.trim());
          }
        }}
        startAdornment={<Search aria-hidden="true" />}
        endAdornment={
          draft ? (
            <button
              type="button"
              onClick={() => {
                clearTimeout(timer.current);
                setDraft("");
                onChange("");
              }}
              aria-label={t("common.clearSearch")}
              className="grid size-7 cursor-pointer place-items-center rounded-md text-fg-subtle hover:bg-surface-2 hover:text-fg"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null
        }
        className="[&_input::-webkit-search-cancel-button]:hidden"
      />
    </div>
  );
}

/** Row above a list: search on the start side, filters and actions on the end side. */
export function ListToolbar({
  search,
  filters,
  actions,
  chips,
}: {
  search?: ReactNode;
  filters?: ReactNode;
  actions?: ReactNode;
  chips?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        {search}
        <div className="flex flex-wrap items-center gap-2">
          {filters}
          {actions}
        </div>
      </div>
      {chips && <div className="flex flex-wrap items-center gap-2">{chips}</div>}
    </div>
  );
}
