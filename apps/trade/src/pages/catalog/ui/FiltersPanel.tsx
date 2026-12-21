import { useId } from "react";
import { useI18n } from "@nb/platform/i18n";
import { AVAILABILITY_FILTERS, useCategoryLabel } from "@/entities/product";
import { MOQ_OPTIONS } from "../model/params";
import type { CatalogListing } from "../model/useCatalogListing";
import {
  FacetCheckboxList,
  FacetRadioList,
  FilterSection,
  type FacetChoice,
} from "./FacetControls";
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

/** Facets of the product listing; every change applies immediately (URL state). */
export function FiltersPanel({ listing }: { listing: CatalogListing }) {
  const { t, currency } = useI18n();
  const categoryLabel = useCategoryLabel();
  const id = useId();
  const { query, facets, moq, prices, update, mode, canSeePrices } = listing;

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
    label: t(`catalog.availability.${value}`),
    count: facets.availability.find((option) => option.value === value)?.count ?? 0,
  }));

  return (
    <div className="flex flex-col">
      {mode !== "category" && categories.length > 0 && (
        <FilterSection title={t("catalog.filter.category")}>
          <FacetCheckboxList
            options={categories}
            selected={query.categories}
            onChange={(category) => update({ category })}
            searchLabel={t("catalog.filter.categorySearch")}
          />
        </FilterSection>
      )}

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

      {canSeePrices && (
        <FilterSection title={t("catalog.filter.price")}>
          <PriceFilter
            min={query.minPrice}
            max={query.maxPrice}
            range={prices}
            onApply={(minPrice, maxPrice) => update({ minPrice, maxPrice })}
          />
          <p className="mt-2 text-xs text-fg-subtle">
            {t("catalog.filter.priceHint", { currency })}
          </p>
        </FilterSection>
      )}

      <FilterSection title={t("catalog.filter.availability")}>
        <FacetCheckboxList
          options={availability}
          selected={query.availability}
          onChange={(availability) => update({ availability })}
        />
      </FilterSection>

      <FilterSection title={t("catalog.filter.moq")}>
        <FacetRadioList<number>
          name={`${id}-moq`}
          value={query.maxMoq ?? 0}
          onChange={(value) => update({ maxMoq: value || null })}
          options={[
            { value: 0, label: t("catalog.filter.anyMoq"), count: moq.any },
            ...MOQ_OPTIONS.map((limit) => ({
              value: limit,
              label: t("catalog.filter.moqUpTo", { count: limit }),
              count: moq[limit],
            })),
          ]}
        />
      </FilterSection>
    </div>
  );
}
