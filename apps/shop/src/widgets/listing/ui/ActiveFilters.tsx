import { useI18n } from "@nb/platform/i18n";
import { Button, Chip } from "@nb/ui";
import { useCategoryLabel, useColorLabel } from "@/entities/product";
import { chipKey, removeChipPatch, type FilterChip } from "../model/params";
import type { Listing } from "../model/useListing";

/** Row of removable chips for the active filters, with "Clear all". */
export function ActiveFilters({ listing }: { listing: Listing }) {
  const { t, formatMoney, formatPercent } = useI18n();
  const categoryLabel = useCategoryLabel();
  const colorLabel = useColorLabel();
  const { chips, query, update, clearFilters } = listing;
  if (!chips.length) return null;

  const label = (chip: FilterChip): string => {
    switch (chip.kind) {
      case "category":
        return categoryLabel(chip.value);
      case "brand":
        return chip.value;
      case "availability":
        return t(`catalog.stock.${chip.value as "in_stock"}`);
      case "color":
        return colorLabel(chip.value);
      case "size":
        return t("catalog.filter.sizeChip", { size: chip.value });
      case "rating":
        return t("catalog.filter.ratingUp", { rating: chip.value });
      case "discount":
        return t("catalog.filter.discountUp", { percent: formatPercent(chip.value / 100) });
      case "price":
        if (chip.min !== null && chip.max !== null)
          return t("catalog.filter.priceRange", {
            min: formatMoney(chip.min),
            max: formatMoney(chip.max),
          });
        return chip.min !== null
          ? t("catalog.filter.priceFrom", { min: formatMoney(chip.min) })
          : t("catalog.filter.priceUpTo", { max: formatMoney(chip.max ?? 0) });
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
