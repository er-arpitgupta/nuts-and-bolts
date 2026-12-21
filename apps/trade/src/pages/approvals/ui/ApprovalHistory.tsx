import { Link } from "react-router";
import { History, SearchX } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { LIST_PAGE_SIZES, useDataList } from "@nb/platform/hooks/useDataList";
import {
  Badge,
  DataTable,
  EmptyState,
  ListToolbar,
  Money,
  Pagination,
  SearchField,
  type Column,
} from "@nb/ui";
import type { Order } from "@/entities/order";
import { decisionOf } from "../model/approvals";

/** Approved and rejected orders, searchable and paginated. */
export function ApprovalHistory({ orders }: { orders: Order[] }) {
  const { t, formatDate } = useI18n();
  const list = useDataList(orders, {
    persistKey: "approvals-history",
    searchText: (order) =>
      [order.number, order.buyerName, order.approval.decidedBy ?? "", order.approval.comment].join(
        " "
      ),
    sorters: {
      decided: (a, b) => (a.approval.decidedAt ?? "").localeCompare(b.approval.decidedAt ?? ""),
      total: (a, b) => a.totals.total - b.totals.total,
    },
    defaultSort: { id: "decided", dir: "desc" },
  });

  if (!orders.length) {
    return (
      <EmptyState
        icon={<History />}
        title={t("approvals.history.empty.title")}
        description={t("approvals.history.empty.body")}
      />
    );
  }

  const columns: Array<Column<Order>> = [
    {
      id: "order",
      header: t("approvals.col.order"),
      cell: (order) => (
        <Link
          to={`/account/orders/${order.number}`}
          className="font-medium whitespace-nowrap text-primary hover:underline"
        >
          {order.number}
        </Link>
      ),
    },
    { id: "buyer", header: t("approvals.col.buyer"), cell: (order) => order.buyerName },
    {
      id: "total",
      header: t("approvals.col.total"),
      sortable: true,
      align: "end",
      cell: (order) => <Money value={order.totals.total} />,
    },
    {
      id: "decision",
      header: t("approvals.col.decision"),
      cell: (order) => {
        const decision = decisionOf(order);
        return (
          <Badge tone={decision === "approved" ? "success" : "danger"} dot>
            {t(`approvals.decision.${decision}`)}
          </Badge>
        );
      },
    },
    {
      id: "decidedBy",
      header: t("approvals.col.decidedBy"),
      cell: (order) => order.approval.decidedBy ?? t("common.na"),
    },
    {
      id: "decided",
      header: t("approvals.col.decidedAt"),
      sortable: true,
      cell: (order) =>
        order.approval.decidedAt ? (
          <time dateTime={order.approval.decidedAt} className="whitespace-nowrap">
            {formatDate(order.approval.decidedAt)}
          </time>
        ) : (
          t("common.na")
        ),
    },
    {
      id: "comment",
      header: t("approvals.col.comment"),
      hideOnMobile: true,
      className: "max-w-64",
      cell: (order) =>
        order.approval.comment ? (
          <span className="line-clamp-2 text-fg-muted" title={order.approval.comment}>
            {order.approval.comment}
          </span>
        ) : (
          <span className="text-fg-subtle">{t("common.na")}</span>
        ),
    },
  ];

  return (
    <>
      <ListToolbar
        search={
          <SearchField
            value={list.query.q}
            onChange={(q) => list.setQuery({ q })}
            label={t("approvals.history.searchLabel")}
            placeholder={t("approvals.history.searchPlaceholder")}
          />
        }
      />
      <DataTable
        columns={columns}
        rows={list.rows}
        getRowId={(order) => order.id}
        sort={list.sort}
        onSort={list.toggleSort}
        caption={t("approvals.history.caption")}
        rowHref={(order) => `/account/orders/${order.number}`}
        empty={<EmptyState compact icon={<SearchX />} title={t("approvals.history.noMatches")} />}
      />
      <Pagination
        className="mt-4"
        page={list.page}
        pageSize={list.pageSize}
        total={list.total}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
        pageSizeOptions={LIST_PAGE_SIZES}
      />
    </>
  );
}
