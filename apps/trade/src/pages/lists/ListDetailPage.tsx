import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ListX, Lock, ShieldAlert, Users } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Badge, ConfirmDialog, EmptyState, PageHeader, buttonVariants, toast } from "@nb/ui";
import { useCartCount } from "@/entities/cart";
import { addItemToList, useListStore, type ListItem } from "@/entities/list";
import { useCatalog, type Product } from "@/entities/product";
import { useCurrentCompany, useCurrentUser } from "@/entities/user";
import { summarizeList, updateItem } from "./model/lists";
import { useListActions } from "./model/useListActions";
import { AddProductCombobox } from "./ui/AddProductCombobox";
import { ListActions } from "./ui/ListActions";
import { ListFormDialog, type ListFormValues } from "./ui/ListFormDialog";
import { ListItemsTable, type ListRow } from "./ui/ListItemsTable";
import { ListSummaryBar } from "./ui/ListSummaryBar";

type Confirm = "replace" | "delete" | null;

export default function ListDetailPage() {
  const { t, formatRelative, formatDateTime } = useI18n();
  const { listId } = useParams();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const list = useListStore((state) => state.lists.find((item) => item.id === listId) ?? null);
  const catalog = useCatalog();
  const actions = useListActions();
  const cartUnits = useCartCount();
  const [editing, setEditing] = useState({ open: false, key: 0 });
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [lastConfirm, setLastConfirm] = useState<Exclude<Confirm, null>>("replace");
  usePageMeta({ title: list?.name ?? t("lists.title"), noIndex: true });

  const summary = useMemo(
    () => (list ? summarizeList(list, catalog.byId) : null),
    [list, catalog.byId]
  );
  const rows: ListRow[] = useMemo(
    () =>
      list
        ? list.items.map((item) => ({ item, product: catalog.byId.get(item.productId) ?? null }))
        : [],
    [list, catalog.byId]
  );

  if (!user) return null;
  const back = { to: "/account/lists", label: t("lists.backToLists") };
  const priced = catalog.status === "success";

  if (!list || !summary) {
    return (
      <>
        <PageHeader title={t("lists.notFoundTitle")} back={back} />
        <EmptyState
          icon={<ListX />}
          title={t("lists.notFoundTitle")}
          description={t("lists.notFoundBody")}
          action={
            <Link to="/account/lists" className={buttonVariants({ variant: "secondary" })}>
              {t("lists.backToLists")}
            </Link>
          }
        />
      </>
    );
  }

  const isOwner = list.userId === user.id;
  const canView = isOwner || (list.shared && list.companyId === user.companyId);
  if (!canView) {
    return (
      <>
        <PageHeader title={t("errors.forbiddenTitle")} back={back} />
        <EmptyState
          icon={<ShieldAlert />}
          title={t("lists.forbiddenTitle")}
          description={t("lists.forbiddenBody")}
          action={
            <Link to="/account/lists" className={buttonVariants({ variant: "secondary" })}>
              {t("lists.backToLists")}
            </Link>
          }
        />
      </>
    );
  }

  const setItems = (updater: (items: ListItem[]) => ListItem[]) =>
    useListStore.getState().setItems(list.id, updater);
  const openConfirm = (kind: Exclude<Confirm, null>) => {
    setLastConfirm(kind);
    setConfirm(kind);
  };

  const onAdd = (product: Product, quantity: number) => {
    addItemToList(list.id, product.id, quantity);
    toast.success(t("lists.addProduct.added", { name: product.title }));
  };

  const onRemove = (row: ListRow) => {
    const index = list.items.findIndex((item) => item.productId === row.item.productId);
    setItems((items) => items.filter((item) => item.productId !== row.item.productId));
    toast.info(
      t("lists.items.removed", { name: row.product?.title ?? String(row.item.productId) }),
      {
        action: {
          label: t("lists.undo"),
          onClick: () =>
            setItems((items) =>
              items.some((item) => item.productId === row.item.productId)
                ? items
                : [...items.slice(0, index), row.item, ...items.slice(index)]
            ),
        },
      }
    );
  };

  const onEdit = (values: ListFormValues) => {
    useListStore.getState().updateList(list.id, values);
    setEditing((current) => ({ ...current, open: false }));
    toast.success(t("lists.updated"));
  };

  const confirmKind = confirm ?? lastConfirm;

  return (
    <>
      <PageHeader
        back={back}
        title={<span className="break-words">{list.name}</span>}
        badge={
          list.shared ? (
            <Badge tone="info">
              <Users aria-hidden="true" />
              {t("lists.shared")}
            </Badge>
          ) : (
            <Badge>
              <Lock aria-hidden="true" />
              {t("lists.private")}
            </Badge>
          )
        }
        description={list.description || (isOwner ? t("lists.noDescriptionOwner") : undefined)}
        actions={
          <ListActions
            isOwner={isOwner}
            empty={summary.lines === 0}
            priced={priced}
            onEdit={() => setEditing((current) => ({ open: true, key: current.key + 1 }))}
            onAddToCart={() => actions.addToCart(list)}
            onReplaceCart={() =>
              cartUnits > 0 ? openConfirm("replace") : actions.addToCart(list, { replace: true })
            }
            onExport={() => actions.exportCsv(list)}
            onDuplicate={() => actions.duplicate(list)}
            onDelete={() => openConfirm("delete")}
          />
        }
      />
      <p className="-mt-3 mb-6 text-sm text-fg-subtle">
        {t("lists.meta", { owner: isOwner ? t("lists.you") : list.ownerName })}
        <span className="mx-2" aria-hidden="true">
          ·
        </span>
        <time dateTime={list.updatedAt} title={formatDateTime(list.updatedAt)}>
          {t("common.updatedAgo", { time: formatRelative(list.updatedAt) })}
        </time>
      </p>

      <div className="flex min-w-0 flex-col gap-4">
        <ListSummaryBar
          summary={summary}
          isOwner={isOwner}
          priced={priced}
          companyName={company?.name}
          onToggleShared={(shared) => {
            useListStore.getState().updateList(list.id, { shared });
            toast.success(shared ? t("lists.nowShared") : t("lists.nowPrivate"));
          }}
        />
        {isOwner ? (
          <AddProductCombobox products={catalog.products} loading={!priced} onAdd={onAdd} />
        ) : (
          <p className="rounded-xl border border-border bg-surface-2/60 px-4 py-3 text-sm text-fg-muted">
            {t("lists.readOnlyNote", { owner: list.ownerName })}
          </p>
        )}
        <ListItemsTable
          rows={rows}
          loading={catalog.status === "pending" && rows.length > 0}
          editable={isOwner}
          onQuantity={(productId, quantity) =>
            setItems((items) => updateItem(items, productId, { quantity }))
          }
          onNote={(productId, note) => setItems((items) => updateItem(items, productId, { note }))}
          onRemove={onRemove}
        />
      </div>

      <ListFormDialog
        key={editing.key}
        open={editing.open}
        onClose={() => setEditing((current) => ({ ...current, open: false }))}
        initial={{ name: list.name, description: list.description, shared: list.shared }}
        companyName={company?.name}
        onSubmit={onEdit}
      />
      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        tone={confirmKind === "replace" ? "primary" : "danger"}
        title={confirmKind === "replace" ? t("lists.replaceTitle") : t("lists.deleteTitle")}
        description={
          confirmKind === "replace"
            ? t("lists.replaceBody", { count: cartUnits, items: summary.lines })
            : t("lists.deleteBody", { name: list.name })
        }
        confirmLabel={confirmKind === "replace" ? t("lists.replaceCart") : t("lists.delete")}
        onConfirm={() => {
          setConfirm(null);
          if (confirmKind === "replace") {
            actions.addToCart(list, { replace: true });
          } else {
            actions.remove(list);
            void navigate("/account/lists", { replace: true });
          }
        }}
      />
    </>
  );
}
