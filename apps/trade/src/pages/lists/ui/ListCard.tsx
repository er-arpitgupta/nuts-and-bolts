import { Link } from "react-router";
import {
  Copy,
  ListChecks,
  Lock,
  MoreVertical,
  Pencil,
  ShoppingCart,
  Trash2,
  Users,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import {
  Badge,
  Button,
  Card,
  CardFooter,
  MenuItem,
  MenuSeparator,
  Popover,
  Skeleton,
} from "@nb/ui";
import type { ListSummary } from "../model/lists";

export function ListCard({
  summary,
  isOwner,
  priced,
  onAddToCart,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  summary: ListSummary;
  isOwner: boolean;
  /** False while the catalogue (prices) is loading. */
  priced: boolean;
  onAddToCart: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { t, formatNumber, formatRelative, formatDateTime, formatMoney } = useI18n();
  const { list } = summary;

  return (
    <Card className="relative flex h-full animate-fade-up flex-col transition-[box-shadow,border-color] hover:border-primary/30 hover:shadow-raised">
      <div className="flex items-start gap-3 px-5 pt-5">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-fg"
          aria-hidden="true"
        >
          <ListChecks className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-fg">
            <Link
              to={`/account/lists/${list.id}`}
              className="line-clamp-2 break-words after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {list.name}
            </Link>
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {list.shared ? (
              <Badge tone="info">
                <Users aria-hidden="true" />
                {t("lists.shared")}
              </Badge>
            ) : (
              <Badge>
                <Lock aria-hidden="true" />
                {t("lists.private")}
              </Badge>
            )}
            {!isOwner && (
              <span className="text-xs text-fg-subtle">
                {t("lists.byOwner", { name: list.ownerName })}
              </span>
            )}
          </div>
        </div>
        <Popover
          role="menu"
          className="relative z-10"
          label={t("lists.actionsFor", { name: list.name })}
          trigger={(props) => (
            <Button
              {...props}
              variant="ghost"
              size="icon-sm"
              aria-label={t("lists.actionsFor", { name: list.name })}
            >
              <MoreVertical aria-hidden="true" />
            </Button>
          )}
        >
          {(close) => (
            <>
              {isOwner && (
                <MenuItem
                  icon={<Pencil aria-hidden="true" />}
                  onSelect={() => {
                    close();
                    onEdit();
                  }}
                >
                  {t("lists.editDetails")}
                </MenuItem>
              )}
              <MenuItem
                icon={<Copy aria-hidden="true" />}
                onSelect={() => {
                  close();
                  onDuplicate();
                }}
              >
                {t("lists.duplicate")}
              </MenuItem>
              {isOwner && (
                <>
                  <MenuSeparator />
                  <MenuItem
                    danger
                    icon={<Trash2 aria-hidden="true" />}
                    onSelect={() => {
                      close();
                      onDelete();
                    }}
                  >
                    {t("lists.delete")}
                  </MenuItem>
                </>
              )}
            </>
          )}
        </Popover>
      </div>

      <p className="mt-3 line-clamp-2 min-h-10 px-5 text-sm text-fg-muted">
        {list.description || t("lists.noDescription")}
      </p>

      <dl className="mx-5 my-4 grid grid-cols-3 gap-2 rounded-xl bg-surface-2/60 p-3 text-center">
        <div className="min-w-0">
          <dt className="truncate text-xs text-fg-subtle">{t("lists.products")}</dt>
          <dd className="mt-0.5 text-sm font-semibold text-fg tabular-nums">
            {formatNumber(summary.lines)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="truncate text-xs text-fg-subtle">{t("lists.units")}</dt>
          <dd className="mt-0.5 text-sm font-semibold text-fg tabular-nums">
            {formatNumber(summary.units)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="truncate text-xs text-fg-subtle">{t("lists.estimatedTotal")}</dt>
          <dd className="mt-0.5 truncate text-sm font-semibold text-fg tabular-nums">
            {priced ? (
              formatMoney(summary.total)
            ) : (
              <Skeleton className="mx-auto h-4 w-14 rounded" />
            )}
          </dd>
        </div>
      </dl>

      <CardFooter className="mt-auto justify-between gap-3">
        <time
          dateTime={list.updatedAt}
          title={formatDateTime(list.updatedAt)}
          className="min-w-0 truncate text-xs text-fg-subtle"
        >
          {t("common.updatedAgo", { time: formatRelative(list.updatedAt) })}
        </time>
        <Button
          size="sm"
          variant="soft"
          className="relative z-10"
          disabled={!priced || summary.lines === 0}
          onClick={onAddToCart}
          icon={<ShoppingCart aria-hidden="true" />}
        >
          {t("lists.addAllToCart")}
          <span className="sr-only">: {list.name}</span>
        </Button>
      </CardFooter>
    </Card>
  );
}
