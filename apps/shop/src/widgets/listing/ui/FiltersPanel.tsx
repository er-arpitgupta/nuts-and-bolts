import { useId } from "react";
import { useI18n } from "@nb/platform/i18n";
import { Rating } from "@nb/ui";
import { AVAILABILITY_FILTERS, useCategoryLabel, without } from "@/entities/product";
import type { Listing } from "../model/useListing";
import {
  FacetCheckboxList,
  FacetRadioList,
  FilterSection,
  type FacetChoice,
} from "./FacetControls";
import { ColorFacet, SizeFacet } from "./OptionFacets";
import { PriceFilter } from "./PriceFilter";

/** Keeps selected values listed even when no product matches them any more (count 0). */
function withSelected(
  options: FacetChoice[],
  selected: readonly string[],
  label: (value: string) => string
) {
  const missing = selected.filter((value) => !options.some((option) => option.value === value));
  return [...options, ...missing.map((value) => ({ value, label: label(value), count: 0 }))];
}

/** Facets of a product listing; every change applies immediately (URL state). */
export function FiltersPanel({ listing }: { listing: Listing }) {
  const { t, currency, formatPercent } = useI18n();
  const categoryLabel = useCategoryLabel();
  const id = useId();
  const { query, facets, prices, update, mode, searched } = listing;

  const categories = withSelected(
    facets.categories.map((option) => ({ ...option, label: categoryLabel(option.value) })),
    query.categories,
    categoryLabel
  );
  const brands = withSelected(
    facets.brands.map((option) => ({ ...option, label: option.value })),
    query.brands,
    (value) => value
  );
  const availability = AVAILABILITY_FILTERS.map((value) => ({
    value,
    label: t(`catalog.stock.${value}`),
    count: facets.availability.find((option) => option.value === value)?.count ?? 0,
  }));
  // "Any rating" counts every product the other filters leave.
  const anyRating = without(searched, query, "rating").length;

  return (
    <div className="flex flex-col">
      {mode !== "category" && categories.length > 1 && (
        <FilterSection title={t("catalog.filter.category")}>
          <FacetCheckboxList
            options={categories}
            selected={query.categories}
            onChange={(category) => update({ category })}
            searchLabel={t("catalog.filter.categorySearch")}
          />
        </FilterSection>
      )}

      <FilterSection title={t("catalog.filter.price")}>
        <PriceFilter
          min={query.minPrice}
          max={query.maxPrice}
          range={prices}
          onApply={(minPrice, maxPrice) => update({ minPrice, maxPrice })}
        />
        <p className="mt-2 text-xs text-fg-subtle">{t("catalog.filter.priceHint", { currency })}</p>
      </FilterSection>

      {brands.length > 0 && (
        <FilterSection title={t("catalog.filter.brand")}>
          <FacetCheckboxList
            options={brands}
            selected={query.brands}
            onChange={(brand) => update({ brand })}
            searchLabel={t("catalog.filter.brandSearch")}
          />
        </FilterSection>
      )}

      {(facets.colors.length > 0 || query.colors.length > 0) && (
        <FilterSection title={t("catalog.filter.color")}>
          <ColorFacet
            options={facets.colors}
            selected={query.colors}
            onChange={(color) => update({ color })}
          />
        </FilterSection>
      )}

      {(facets.sizes.length > 0 || query.sizes.length > 0) && (
        <FilterSection title={t("catalog.filter.size")}>
          <SizeFacet
            options={facets.sizes}
            selected={query.sizes}
            onChange={(size) => update({ size })}
          />
        </FilterSection>
      )}

      <FilterSection title={t("catalog.filter.rating")}>
        <FacetRadioList<number>
          name={`${id}-rating`}
          value={query.rating}
          onChange={(rating) => update({ rating })}
          options={[
            { value: 0, label: t("catalog.filter.anyRating"), count: anyRating },
            ...facets.ratings.map((option) => ({
              value: option.value,
              count: option.count,
              label: (
                <>
                  <span aria-hidden="true" className="flex">
                    <Rating value={option.value} />
                  </span>
                  <span>{t("catalog.filter.ratingUp", { rating: option.value })}</span>
                </>
              ),
            })),
          ]}
        />
      </FilterSection>

      <FilterSection title={t("catalog.filter.discount")}>
        <FacetRadioList<number>
          name={`${id}-discount`}
          value={query.minDiscount}
          onChange={(discount) => update({ discount })}
          options={[
            { value: 0, label: t("catalog.filter.anyDiscount") },
            ...facets.discounts.map((option) => ({
              value: option.value,
              count: option.count,
              label: t("catalog.filter.discountUp", { percent: formatPercent(option.value / 100) }),
            })),
          ]}
        />
      </FilterSection>

      <FilterSection title={t("catalog.filter.availability")}>
        <FacetCheckboxList
          options={availability}
          selected={query.availability}
          onChange={(value) => update({ availability: value })}
        />
      </FilterSection>
    </div>
  );
}
