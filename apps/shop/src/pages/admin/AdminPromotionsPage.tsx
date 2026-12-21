import { useState } from "react";
import { Pencil, Plus, TicketPercent, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useDataList } from "@nb/platform/hooks/useDataList";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param } from "@nb/platform/hooks/useUrlState";
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ListToolbar,
  PageHeader,
  Pagination,
  SearchField,
  Select,
  toast,
  type Column,
  type Tone,
} from "@nb/ui";
import { useCatalog } from "@/entities/product";
import {
  STATUS_ORDER,
  promotionStatus,
  usePromotions,
  usePromotionsStore,
  type Promotion,
  type PromotionStatus,
} from "@/entities/promotion";
import { PromotionFormDialog } from "./ui/PromotionFormDialog";

const STATUSES = [
  "live",
  "scheduled",
  "inactive",
  "used_up",
  "expired",
] as const satisfies readonly PromotionStatus[];
const STATUS_TONE: Record<PromotionStatus, Tone> = {
  live: "success",
  scheduled: "info",
  inactive: "neutral",
  used_up: "warning",
  expired: "neutral",
};

/** Promotions: codes, automatic offers and flash sales with status, uses and editing. */
export default function AdminPromotionsPage() {
  const { t, formatMoney, formatDateTime, formatNumber, formatList } = useI18n();
  const promotions = usePromotions();
  const { byId } = useCatalog();
  const [now] = useState(() => Date.now());
  const [editing, setEditing] = useState<{ open: boolean; promotion: Promotion | null }>({
    open: false,
    promotion: null,
  });
  const [deleting, setDeleting] = useState<Promotion | null>(null);
  usePageMeta({ title: t("admin.promotions.title"), noIndex: true });

  const status = (promotion: Promotion) => promotionStatus(promotion, now);
  const list = useDataList(promotions, {
    persistKey: "admin-promotions",
    searchText: (promotion) =>
      [promotion.name, promotion.code ?? "", promotion.affiliate ?? ""].join(" "),
    sorters: {
      status: (a, b) => STATUS_ORDER[status(a)] - STATUS_ORDER[status(b)],
      name: (a, b) => a.name.localeCompare(b.name),
      uses: (a, b) => a.uses - b.uses,
    },
    defaultSort: { id: "status", dir: "asc" },
    filters: { status: param.enum(["", ...STATUSES], "") },
    filterFn: (promotion, query) => !query.status || status(promotion) === query.status,
    defaultPageSize: 25,
  });
  const { query, setQuery } = list;

  const offer = (promotion: Promotion) => {
    switch (promotion.kind) {
      case "amount":
        return t("admin.promotions.offer.amount", { amount: formatMoney(promotion.value) });
      case "free_shipping":
        return t("admin.promotions.offer.free_shipping");
      case "bogo":
        return t("admin.promotions.offer.bogo", { value: promotion.value });
      case "gift":
        return t("admin.promotions.offer.gift", {
          product:
            (promotion.giftProductId !== null && byId.get(promotion.giftProductId)?.title) ||
            t("common.na"),
        });
      default:
        return t("admin.promotions.offer.percent", { value: promotion.value });
    }
  };
  const scope = (promotion: Promotion) =>
    [
      promotion.categories.length
        ? t("admin.promotions.scope.categories", { count: promotion.categories.length })
        : null,
      promotion.productIds.length
        ? t("admin.promotions.scope.products", { count: promotion.productIds.length })
        : null,
      !promotion.categories.length && !promotion.productIds.length
        ? t("admin.promotions.scope.all")
        : null,
      promotion.minSubtotal > 0
        ? t("admin.promotions.scope.minimum", { amount: formatMoney(promotion.minSubtotal) })
        : null,
    ].filter((item): item is string => item !== null);
  const schedule = (promotion: Promotion) =>
    promotion.startsAt && promotion.endsAt
      ? t("admin.promotions.schedule.range", {
          from: formatDateTime(promotion.startsAt),
          to: formatDateTime(promotion.endsAt),
        })
      : promotion.endsAt
        ? t("admin.promotions.schedule.until", { date: formatDateTime(promotion.endsAt) })
        : promotion.startsAt
          ? t("admin.promotions.schedule.from", { date: formatDateTime(promotion.startsAt) })
          : t("admin.promotions.schedule.always");

  const columns: Array<Column<Promotion>> = [
    {
      id: "name",
      header: t("admin.promotions.col.name"),
      sortable: true,
      cell: (promotion) => (
        <span className="flex min-w-0 flex-col gap-1">
          <span className="font-medium text-fg">{promotion.name}</span>
          <span className="flex flex-wrap gap-1">
            {promotion.flash && <Badge tone="danger">{t("admin.promotions.flash")}</Badge>}
            {promotion.affiliate && (
              <Badge tone="accent">
                {t("admin.promotions.affiliate", { partner: promotion.affiliate })}
              </Badge>
            )}
            {promotion.firstOrderOnly && <Badge>{t("admin.promotions.firstOrder")}</Badge>}
          </span>
        </span>
      ),
    },
    {
      id: "code",
      header: t("admin.promotions.col.code"),
      cell: (promotion) =>
        promotion.code ? (
          <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-semibold text-fg">
            {promotion.code}
          </code>
        ) : (
          <span className="text-xs text-fg-subtle">{t("admin.promotions.automatic")}</span>
        ),
    },
    {
      id: "offer",
      header: t("admin.promotions.col.offer"),
      cell: (promotion) => (
        <span className="flex flex-col">
          <span className="font-medium">{offer(promotion)}</span>
          <span className="text-xs text-fg-subtle">{formatList(scope(promotion), "unit")}</span>
        </span>
      ),
    },
    {
      id: "schedule",
      header: t("admin.promotions.col.schedule"),
      hideOnMobile: true,
      cell: (promotion) => <span className="text-xs text-fg-muted">{schedule(promotion)}</span>,
    },
    {
      id: "uses",
      header: t("admin.promotions.col.uses"),
      sortable: true,
      align: "end",
      cell: (promotion) => (
        <span className="tabular-nums">
          {promotion.maxUses === null
            ? formatNumber(promotion.uses)
            : t("admin.promotions.uses", {
                uses: formatNumber(promotion.uses),
                max: formatNumber(promotion.maxUses),
              })}
        </span>
      ),
    },
    {
      id: "status",
      header: t("admin.promotions.col.status"),
      sortable: true,
      cell: (promotion) => (
        <Badge tone={STATUS_TONE[status(promotion)]} dot>
          {t(`admin.promotions.status.${status(promotion)}`)}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      align: "end",
      cell: (promotion) => (
        <span className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("admin.promotions.edit", { name: promotion.name })}
            title={t("common.edit")}
            onClick={() => setEditing({ open: true, promotion })}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("admin.promotions.delete", { name: promotion.name })}
            title={t("common.delete")}
            onClick={() => setDeleting(promotion)}
            className="hover:text-danger"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("admin.promotions.title")}
        description={t("admin.promotions.description")}
        actions={
          <Button
            icon={<Plus aria-hidden="true" />}
            onClick={() => setEditing({ open: true, promotion: null })}
          >
            {t("admin.promotions.create")}
          </Button>
        }
      />
      <ListToolbar
        search={
          <SearchField
            value={query.q}
            onChange={(q) => setQuery({ q })}
            label={t("admin.promotions.searchLabel")}
            placeholder={t("admin.promotions.searchPlaceholder")}
          />
        }
        filters={
          <Select
            aria-label={t("admin.filter.status")}
            value={query.status}
            onValueChange={(value) => setQuery({ status: value })}
            className="w-48"
            options={[
              { value: "", label: t("admin.promotions.allStatuses") },
              ...STATUSES.map((value) => ({ value, label: t(`admin.promotions.status.${value}`) })),
            ]}
          />
        }
      />
      <p className="mb-3 text-sm text-fg-muted" aria-live="polite">
        {t("admin.promotions.count", { count: list.total })}
      </p>
      <DataTable
        columns={columns}
        rows={list.rows}
        getRowId={(promotion) => promotion.id}
        sort={list.sort}
        onSort={list.toggleSort}
        caption={t("admin.promotions.caption")}
        empty={
          <EmptyState
            icon={<TicketPercent />}
            title={t("admin.promotions.empty.title")}
            description={t("admin.promotions.empty.body")}
          />
        }
      />
      <Pagination
        className="mt-4"
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
      />

      <PromotionFormDialog
        open={editing.open}
        promotion={editing.promotion}
        onClose={() => setEditing((current) => ({ ...current, open: false }))}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("admin.promotions.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("admin.promotions.deleteBody")}
        confirmLabel={t("common.delete")}
        onConfirm={() => {
          if (deleting) usePromotionsStore.getState().remove(deleting.id);
          setDeleting(null);
          toast.success(t("admin.promotions.deleted"));
        }}
      />
    </>
  );
}
