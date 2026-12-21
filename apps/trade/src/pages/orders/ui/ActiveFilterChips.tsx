import { useI18n } from "@nb/platform/i18n";
import { Button, Chip } from "@nb/ui";
import type { ActiveFilter } from "../model/filter-chips";

/** Removable chips for the active filters plus "Clear filters". Renders nothing when none apply. */
export function ActiveFilterChips({
  filters,
  onClear,
}: {
  filters: ActiveFilter[];
  onClear: () => void;
}) {
  const { t } = useI18n();
  if (!filters.length) return null;
  return (
    <>
      {filters.map((filter) => (
        <Chip
          key={filter.id}
          onRemove={filter.onRemove}
          removeLabel={t("orders.filter.remove", { filter: filter.label })}
        >
          {filter.label}
        </Chip>
      ))}
      <Button variant="link" size="sm" onClick={onClear} className="text-xs">
        {t("orders.filter.clear")}
      </Button>
    </>
  );
}
