import { useCallback, useMemo } from "react";
import { useI18n } from "@nb/platform/i18n";
import { useCatalog } from "@/entities/product";
import { bestSellers } from "@/entities/recommendation";
import { CollectionPage } from "./ui/CollectionPage";

/** How many products the best-seller ranking shows. */
const TOP = 50;

/** `/bestsellers`: the most popular products, ranked (the rank stays with a product when sorting). */
export default function BestSellersPage() {
  const { t } = useI18n();
  const { products } = useCatalog();
  const ranked = useMemo(() => bestSellers(products, TOP), [products]);
  const ranks = useMemo(
    () => new Map(ranked.map((product, index) => [product.id, index + 1])),
    [ranked]
  );
  const rankOf = useCallback((id: number) => ranks.get(id), [ranks]);

  return (
    <CollectionPage
      id="bestsellers"
      path="/bestsellers"
      title={t("collections.bestsellers.title")}
      description={t("collections.bestsellers.description", { count: ranked.length || TOP })}
      metaDescription={t("collections.bestsellers.metaDescription")}
      products={ranked}
      defaultSort="popular"
      rankOf={rankOf}
      empty={{ title: t("catalog.empty.title"), body: t("catalog.empty.body") }}
    />
  );
}
