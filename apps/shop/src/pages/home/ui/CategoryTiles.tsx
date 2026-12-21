import { Link } from "react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { RemoteImg, SectionHeader, Skeleton } from "@nb/ui";
import type { CategoryTile } from "../model/home";

const groupHref = (categories: readonly string[]) => `/products?category=${categories.join(",")}`;

/** Category groups with icon, product count and three popular products. */
export function CategoryTiles({ tiles, loading }: { tiles: CategoryTile[]; loading: boolean }) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="home-categories">
      <SectionHeader
        id="home-categories"
        title={t("home.categories.title")}
        description={t("home.categories.description")}
        action={
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {t("nav.shopAll")}
            <ArrowRight className="size-4 flip-rtl" aria-hidden="true" />
          </Link>
        }
      />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {tiles.map(({ group, count, previews }, index) => (
          <li
            key={group.id}
            className="animate-fade-up"
            style={{ animationDelay: `${index * 40}ms` }}
          >
            <Link
              to={groupHref(group.categories)}
              className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-(--ease-out-expo) hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-raised sm:p-5"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-fg [&_svg]:size-5">
                <group.icon aria-hidden="true" />
              </span>
              <span className="mt-4 text-sm leading-5 font-semibold text-fg sm:text-base">
                {t(`catalog.group.${group.id}` as MessageKey)}
              </span>
              <span className="mt-0.5 text-xs text-fg-muted tabular-nums sm:text-sm">
                {loading ? (
                  <Skeleton className="mt-1 h-3.5 w-20" />
                ) : (
                  t("catalog.categoryCount", { count })
                )}
              </span>
              <span className="mt-auto flex items-center pt-4" aria-hidden="true">
                {previews.map((product) => (
                  <RemoteImg
                    key={product.id}
                    src={product.thumbnail}
                    alt=""
                    loading="lazy"
                    className="-ms-2.5 size-10 rounded-full border-2 border-surface bg-surface-2 object-contain first:ms-0 sm:size-11"
                  />
                ))}
              </span>
              <ArrowUpRight
                className="absolute end-4 top-4 size-4 flip-rtl text-fg-subtle opacity-0 transition-[opacity,translate] duration-300 group-hover:translate-x-0.5 group-hover:opacity-100 rtl:group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
