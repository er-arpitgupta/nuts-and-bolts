import { useI18n } from "@nb/platform/i18n";
import { Button, Chip } from "@nb/ui";
import { useCategoryLabel } from "@/entities/product";
import { chipKey, removeChipPatch, type FilterChip } from "../model/params";
import type { CatalogListing } from "../model/useCatalogListing";

/** Row of removable chips for the active filters, with "Clear all". */
export function ActiveFilters({ listing }: { listing: CatalogListing }) {
  const { t, formatMoney } = useI18n();
  const categoryLabel = useCategoryLabel();
  const { chips, query, update, clearFilters } = listing;
  if (!chips.length) return null;

  const label = (chip: FilterChip): string => {
    switch (chip.kind) {
      case "category":
        return categoryLabel(chip.value);
      case "brand":
        return chip.value;
      case "availability":
        return t(`catalog.availability.${chip.value as "in_stock"}`);
      case "price":
        if (chip.min !== null && chip.max !== null)
          return t("catalog.filter.priceRange", {
            min: formatMoney(chip.min),
            max: formatMoney(chip.max),
          });
        return chip.min !== null
          ? t("catalog.filter.priceFrom", { min: formatMoney(chip.min) })
          : t("catalog.filter.priceUpTo", { max: formatMoney(chip.max ?? 0) });
      case "moq":
        return t("catalog.filter.moqChip", { count: chip.value });
    }
  };

  return (
    <div
      className="mb-4 flex flex-wrap items-center gap-2"
      aria-label={t("catalog.filter.active", { count: chips.length })}
      role="group"
    >
      {chips.map((chip) => {
        const text = label(chip);
        return (
          <Chip
            key={chipKey(chip)}
            onRemove={() => update(removeChipPatch(query, chip))}
            removeLabel={t("catalog.filter.remove", { label: text })}
          >
            {text}
          </Chip>
        );
      })}
      <Button variant="link" size="sm" onClick={clearFilters} className="ms-1">
        {t("common.clearAll")}
      </Button>
    </div>
  );
}
