import { Link } from "react-router";
import { cn } from "@nb/platform/lib/cn";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import type { CategoryGroup } from "@nb/commerce/product";
import { categoryPath, useCategoryLabel } from "@/entities/product";

/** The other categories of the same group as links, so shoppers can hop between them. */
export function CategoryLinks({
  group,
  current,
}: {
  group: CategoryGroup;
  current: string | null;
}) {
  const { t } = useI18n();
  const categoryLabel = useCategoryLabel();
  if (group.categories.length < 2) return null;
  return (
    <nav aria-label={t(`catalog.group.${group.id}` as MessageKey)} className="-mx-4 mb-6 sm:mx-0">
      <ul className="scrollbar-none flex gap-2 overflow-x-auto px-4 pb-1 sm:flex-wrap sm:px-0">
        {group.categories.map((slug) => {
          const active = slug === current;
          return (
            <li key={slug} className="shrink-0">
              <Link
                to={categoryPath(slug)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors",
                  active
                    ? "border-primary bg-primary-soft text-primary-soft-fg"
                    : "border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg"
                )}
              >
                {categoryLabel(slug)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
