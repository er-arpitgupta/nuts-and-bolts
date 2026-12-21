import { useNavigate } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { toCsv } from "@nb/platform/lib/csv";
import { downloadText } from "@nb/platform/lib/download";
import { slugify } from "@nb/platform/lib/slug";
import { toast } from "@nb/ui";
import { cartActions } from "@/entities/cart";
import { useListStore, type RequisitionList } from "@/entities/list";
import { useCatalog } from "@/entities/product";
import { useCurrentUser } from "@/entities/user";
import { listCsvRows } from "./lists";

/** Actions shared by the lists overview and the list detail page. */
export function useListActions() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const catalog = useCatalog();

  const viewCart = { label: t("lists.viewCart"), onClick: () => void navigate("/cart") };

  return {
    catalogReady: catalog.status === "success",
    addToCart(list: RequisitionList, { replace = false }: { replace?: boolean } = {}) {
      if (!user) return;
      const available = list.items.filter((item) => catalog.byId.has(item.productId));
      if (!available.length) {
        toast.error(t("lists.nothingToAdd"));
        return;
      }
      cartActions.merge(user.id, available, catalog.products, { replace });
      const message = replace
        ? t("lists.cartReplaced", { count: available.length })
        : t("lists.addedToCart", { count: available.length });
      toast.success(message, { action: viewCart });
    },
    create(
      values: { name: string; description: string; shared: boolean },
      items: RequisitionList["items"] = []
    ) {
      if (!user) return null;
      return useListStore
        .getState()
        .createList(
          { userId: user.id, companyId: user.companyId, ownerName: user.name, ...values },
          items
        );
    },
    duplicate(list: RequisitionList) {
      if (!user) return;
      const copy = useListStore.getState().createList(
        {
          userId: user.id,
          companyId: user.companyId,
          ownerName: user.name,
          name: t("lists.copyOf", { name: list.name }),
          description: list.description,
          shared: false,
        },
        list.items.map((item) => ({ ...item }))
      );
      toast.success(t("lists.duplicated", { name: copy.name }));
      void navigate(`/account/lists/${copy.id}`);
    },
    remove(list: RequisitionList) {
      useListStore.getState().deleteList(list.id);
      toast.success(t("lists.deleted", { name: list.name }));
    },
    exportCsv(list: RequisitionList) {
      const rows = listCsvRows(list, catalog.byId, {
        sku: t("lists.csv.sku"),
        product: t("lists.csv.product"),
        quantity: t("lists.csv.quantity"),
        unitPrice: t("lists.csv.unitPrice"),
        lineTotal: t("lists.csv.lineTotal"),
        note: t("lists.csv.note"),
      });
      downloadText(`${slugify(list.name) || "requisition-list"}.csv`, toCsv(rows));
      toast.success(t("lists.exported"));
    },
  };
}
