import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { ListPlus, Plus, SearchX } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useDataList } from "@nb/platform/hooks/useDataList";
import { param } from "@nb/platform/hooks/useUrlState";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ListToolbar,
  PageHeader,
  Pagination,
  SearchField,
  SegmentedControl,
  Select,
  toast,
} from "@nb/ui";
import { useListStore, useVisibleLists, type RequisitionList } from "@/entities/list";
import { useCatalog } from "@/entities/product";
import { useCurrentCompany, useCurrentUser } from "@/entities/user";
import {
  inScope,
  LIST_SCOPES,
  summarizeList,
  type ListScope,
  type ListSummary,
} from "./model/lists";
import { useListActions } from "./model/useListActions";
import { ListCard } from "./ui/ListCard";
import { ListFormDialog, type ListFormValues } from "./ui/ListFormDialog";

const FILTERS = { scope: param.enum(LIST_SCOPES, "") };
const SORTS = [
  { id: "updated", dir: "desc" },
  { id: "name", dir: "asc" },
  { id: "items", dir: "desc" },
  { id: "total", dir: "desc" },
] as const;
const PAGE_SIZES = [12, 24, 48] as const;

export default function ListsPage() {
  const { t } = useI18n();
  usePageMeta({ title: t("lists.title"), noIndex: true });
  const navigate = useNavigate();
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const lists = useVisibleLists(user?.id, user?.companyId);
  const catalog = useCatalog();
  const actions = useListActions();
  const [form, setForm] = useState<{ open: boolean; list: RequisitionList | null; key: number }>({
    open: false,
    list: null,
    key: 0,
  });
  const [deleting, setDeleting] = useState<{ open: boolean; list: RequisitionList | null }>({
    open: false,
    list: null,
  });

  const summaries = useMemo(
    () => lists.map((list) => summarizeList(list, catalog.byId)),
    [lists, catalog.byId]
  );
  const data = useDataList<ListSummary, typeof FILTERS>(summaries, {
    persistKey: "lists",
    searchText: ({ list }) => `${list.name} ${list.description} ${list.ownerName}`,
    sorters: {
      updated: (a, b) => a.list.updatedAt.localeCompare(b.list.updatedAt),
      name: (a, b) => a.list.name.localeCompare(b.list.name),
      items: (a, b) => a.lines - b.lines,
      total: (a, b) => a.total - b.total,
    },
    defaultSort: { id: "updated", dir: "desc" },
    filters: FILTERS,
    filterFn: (row, query) => inScope(row.list, user?.id ?? "", query.scope),
    defaultPageSize: 12,
  });
  if (!user) return null;

  const openForm = (list: RequisitionList | null) =>
    setForm((current) => ({ open: true, list, key: current.key + 1 }));
  const closeForm = () => setForm((current) => ({ ...current, open: false }));

  const onSubmit = (values: ListFormValues) => {
    if (form.list) {
      useListStore.getState().updateList(form.list.id, values);
      toast.success(t("lists.updated"));
      closeForm();
      return;
    }
    const created = actions.create(values);
    closeForm();
    if (created) {
      toast.success(t("lists.createdToast", { name: created.name }));
      void navigate(`/account/lists/${created.id}`);
    }
  };

  const sortValue = `${data.sort.id}:${data.sort.dir}`;
  const scopeOptions: Array<{ value: ListScope; label: string }> = [
    { value: "", label: t("lists.scope.all") },
    { value: "mine", label: t("lists.scope.mine") },
    { value: "team", label: t("lists.scope.team") },
  ];

  return (
    <>
      <PageHeader
        title={t("lists.title")}
        description={t("lists.description")}
        actions={
          <Button onClick={() => openForm(null)} icon={<Plus aria-hidden="true" />}>
            {t("lists.newList")}
          </Button>
        }
      />

      {lists.length === 0 ? (
        <EmptyState
          icon={<ListPlus />}
          title={t("lists.emptyTitle")}
          description={t("lists.emptyBody")}
          action={
            <Button onClick={() => openForm(null)} icon={<Plus aria-hidden="true" />}>
              {t("lists.newList")}
            </Button>
          }
        />
      ) : (
        <>
          <ListToolbar
            search={
              <SearchField
                label={t("lists.searchLabel")}
                placeholder={t("lists.searchPlaceholder")}
                value={data.query.q}
                onChange={(q) => data.setQuery({ q })}
              />
            }
            filters={
              <>
                <SegmentedControl
                  label={t("lists.scope.label")}
                  options={scopeOptions}
                  value={data.query.scope}
                  onValueChange={(scope) => data.setQuery({ scope })}
                  size="sm"
                />
                <div className="flex items-center gap-2 text-sm text-fg-muted">
                  <span className="sr-only sm:not-sr-only" aria-hidden="true">
                    {t("common.sortBy")}
                  </span>
                  <Select
                    selectSize="sm"
                    aria-label={t("common.sortBy")}
                    value={sortValue}
                    onValueChange={(value) => {
                      const [id, dir] = value.split(":") as [string, "asc" | "desc"];
                      data.setQuery({ sort: id, dir });
                    }}
                    className="w-48"
                    options={SORTS.map((sort) => ({
                      value: `${sort.id}:${sort.dir}`,
                      label: t(`lists.sort.${sort.id}`),
                    }))}
                  />
                </div>
              </>
            }
          />
          <p className="sr-only" aria-live="polite">
            {t("lists.resultCount", { count: data.total })}
          </p>

          {data.total === 0 ? (
            <EmptyState
              compact
              icon={<SearchX />}
              title={t("lists.noMatchesTitle")}
              description={t("lists.noMatchesBody")}
              action={
                <Button variant="secondary" onClick={() => data.reset()}>
                  {t("lists.clearFilters")}
                </Button>
              }
            />
          ) : (
            <>
              <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {data.rows.map((summary) => (
                  <li key={summary.list.id}>
                    <ListCard
                      summary={summary}
                      isOwner={summary.list.userId === user.id}
                      priced={catalog.status === "success"}
                      onAddToCart={() => actions.addToCart(summary.list)}
                      onEdit={() => openForm(summary.list)}
                      onDuplicate={() => actions.duplicate(summary.list)}
                      onDelete={() => setDeleting({ open: true, list: summary.list })}
                    />
                  </li>
                ))}
              </ul>
              <Pagination
                className="mt-6"
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                onPageChange={data.setPage}
                onPageSizeChange={data.setPageSize}
                pageSizeOptions={PAGE_SIZES}
              />
            </>
          )}
        </>
      )}

      <ListFormDialog
        key={form.key}
        open={form.open}
        onClose={closeForm}
        initial={
          form.list
            ? { name: form.list.name, description: form.list.description, shared: form.list.shared }
            : undefined
        }
        companyName={company?.name}
        onSubmit={onSubmit}
      />
      <ConfirmDialog
        open={deleting.open}
        onClose={() => setDeleting((current) => ({ ...current, open: false }))}
        onConfirm={() => {
          if (deleting.list) actions.remove(deleting.list);
          setDeleting((current) => ({ ...current, open: false }));
        }}
        title={t("lists.deleteTitle")}
        description={t("lists.deleteBody", { name: deleting.list?.name ?? "" })}
        confirmLabel={t("lists.delete")}
      />
    </>
  );
}
