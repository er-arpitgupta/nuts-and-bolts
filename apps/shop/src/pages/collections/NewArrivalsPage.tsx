import { useMemo, useState } from "react";
import { useI18n } from "@nb/platform/i18n";
import { useCatalog } from "@/entities/product";
import { NEW_ARRIVAL_DAYS, newArrivals } from "@/entities/recommendation";
import { CollectionPage } from "./ui/CollectionPage";

/** `/new`: products released in the last 30 days, newest first. */
export default function NewArrivalsPage() {
  const { t } = useI18n();
  const { products } = useCatalog();
  const [now] = useState(() => Date.now());
  const arrivals = useMemo(() => newArrivals(products, now), [products, now]);

  return (
    <CollectionPage
      id="new"
      path="/new"
      title={t("collections.new.title")}
      description={t("collections.new.description", { days: NEW_ARRIVAL_DAYS })}
      metaDescription={t("collections.new.metaDescription")}
      products={arrivals}
      defaultSort="newest"
      empty={{ title: t("collections.new.emptyTitle"), body: t("collections.new.emptyBody") }}
    />
  );
}
