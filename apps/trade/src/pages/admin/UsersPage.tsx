import { useMemo, useState } from "react";
import { SearchX, UserCheck, UserPlus, Users, UserX } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useDataList } from "@nb/platform/hooks/useDataList";
import { param } from "@nb/platform/hooks/useUrlState";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ListToolbar,
  Money,
  PageHeader,
  Pagination,
  SearchField,
  Select,
  toast,
  type Column,
} from "@nb/ui";
import {
  canManageUser,
  resetUserPassword,
  RoleBadge,
  setUserActive,
  useCompanies,
  useCurrentUser,
  UserAvatar,
  useUsers,
  visibleUsers,
  type User,
} from "@/entities/user";
import {
  compareLimits,
  compareRoles,
  displayRole,
  partitionForStatus,
  ROLE_FILTERS,
  STATUS_FILTERS,
} from "./model/users";
import { TempPasswordDialog } from "./ui/TempPasswordDialog";
import { UserActionsMenu } from "./ui/UserActionsMenu";
import { UserFormDialog } from "./ui/UserFormDialog";
import { UserStats } from "./ui/UserStats";

const FILTERS = {
  role: param.enum(ROLE_FILTERS, ""),
  status: param.enum(STATUS_FILTERS, ""),
  company: param.string(),
};

type ConfirmKind = "reset" | "deactivate" | "bulkActivate" | "bulkDeactivate";

export default function UsersPage() {
  const { t, formatRelative, formatDateTime } = useI18n();
  usePageMeta({ title: t("admin.users.title"), noIndex: true });
  const actor = useCurrentUser();
  const users = useUsers();
  const companies = useCompanies();
  const rows = useMemo(() => visibleUsers(users, actor), [users, actor]);
  const companyName = (companyId: string) =>
    companies.find((company) => company.id === companyId)?.name ?? "";

  const data = useDataList<User, typeof FILTERS>(rows, {
    persistKey: "admin-users",
    searchText: (user) =>
      `${user.name} ${user.email} ${user.jobTitle} ${companyName(user.companyId)}`,
    sorters: {
      name: (a, b) => a.name.localeCompare(b.name),
      role: compareRoles,
      company: (a, b) => companyName(a.companyId).localeCompare(companyName(b.companyId)),
      limit: compareLimits,
      status: (a, b) => Number(b.isActive) - Number(a.isActive),
      lastLogin: (a, b) => (a.lastLoginAt ?? "").localeCompare(b.lastLoginAt ?? ""),
    },
    defaultSort: { id: "name", dir: "asc" },
    filters: FILTERS,
    filterFn: (user, query) =>
      (!query.role || displayRole(user) === query.role) &&
      (!query.status || (query.status === "active") === user.isActive) &&
      (!query.company || user.companyId === query.company),
  });

  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [form, setForm] = useState<{ open: boolean; user: User | null; key: number }>({
    open: false,
    user: null,
    key: 0,
  });
  const [temp, setTemp] = useState<{
    open: boolean;
    user: User | null;
    password: string;
    reason: "created" | "reset";
  }>({
    open: false,
    user: null,
    password: "",
    reason: "created",
  });
  const [confirm, setConfirm] = useState<{
    open: boolean;
    kind: ConfirmKind;
    user: User | null;
    count: number;
  }>({ open: false, kind: "reset", user: null, count: 0 });
  const [busy, setBusy] = useState(false);

  if (!actor) return null;

  const selectedUsers = data.filtered.filter((user) => selected.has(user.id));
  const activeCount = rows.filter((user) => user.isActive).length;
  const openForm = (user: User | null) =>
    setForm((current) => ({ open: true, user, key: current.key + 1 }));
  const closeForm = () => setForm((current) => ({ ...current, open: false }));
  const ask = (kind: ConfirmKind, user: User | null = null) =>
    setConfirm({ open: true, kind, user, count: selectedUsers.length });
  const closeConfirm = () => setConfirm((current) => ({ ...current, open: false }));

  const activate = (user: User) => {
    const result = setUserActive(actor, user.id, true);
    if (result.ok) toast.success(t("admin.users.activated", { name: user.name }));
    else toast.error(t(result.error ?? "admin.users.notAllowed"));
  };

  const runConfirm = async () => {
    const { kind, user } = confirm;
    if (kind === "reset" && user) {
      setBusy(true);
      const result = await resetUserPassword(actor, user.id);
      setBusy(false);
      closeConfirm();
      if (result.ok)
        setTemp({ open: true, user, password: result.temporaryPassword, reason: "reset" });
      else toast.error(t(result.error));
      return;
    }
    if (kind === "deactivate" && user) {
      const result = setUserActive(actor, user.id, false);
      closeConfirm();
      if (result.ok) toast.success(t("admin.users.deactivated", { name: user.name }));
      else toast.error(t(result.error ?? "admin.users.notAllowed"));
      return;
    }
    const active = kind === "bulkActivate";
    const { changeable, skipped } = partitionForStatus(actor, selectedUsers, active);
    for (const target of changeable) setUserActive(actor, target.id, active);
    closeConfirm();
    setSelected(new Set());
    toast.success(
      active
        ? t("admin.users.bulkActivated", { count: changeable.length })
        : t("admin.users.bulkDeactivated", { count: changeable.length }),
      skipped.length
        ? { description: t("admin.users.bulkSkipped", { count: skipped.length }) }
        : undefined
    );
  };

  const confirmText = (() => {
    const name = confirm.user?.name ?? "";
    const { count } = confirm;
    switch (confirm.kind) {
      case "reset":
        return {
          title: t("admin.users.resetTitle", { name }),
          body: t("admin.users.resetBody"),
          label: t("admin.users.resetPassword"),
          tone: "primary" as const,
        };
      case "deactivate":
        return {
          title: t("admin.users.deactivateTitle", { name }),
          body: t("admin.users.deactivateBody"),
          label: t("admin.users.deactivate"),
          tone: "danger" as const,
        };
      case "bulkActivate":
        return {
          title: t("admin.users.bulkActivateTitle", { count }),
          body: t("admin.users.bulkActivateBody"),
          label: t("admin.users.activate"),
          tone: "primary" as const,
        };
      default:
        return {
          title: t("admin.users.bulkDeactivateTitle", { count }),
          body: t("admin.users.deactivateBody"),
          label: t("admin.users.deactivate"),
          tone: "danger" as const,
        };
    }
  })();

  const columns: Array<Column<User>> = [
    {
      id: "name",
      header: t("admin.users.col.user"),
      sortable: true,
      cell: (user) => (
        <div className={cn("flex min-w-0 items-center gap-3", !user.isActive && "opacity-60")}>
          <UserAvatar user={user} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-fg">{user.name}</p>
            <p className="truncate text-xs text-fg-subtle">{user.email}</p>
            {actor.isSuperAdmin && user.jobTitle && (
              <p className="truncate text-xs text-fg-muted">{user.jobTitle}</p>
            )}
          </div>
        </div>
      ),
    },
    // The store operator sees a company column instead; the job title moves under the name.
    ...(actor.isSuperAdmin
      ? []
      : [
          {
            id: "jobTitle",
            header: t("admin.users.col.jobTitle"),
            hideOnMobile: true,
            cell: (user: User) => (
              <span className="text-fg-muted">{user.jobTitle || t("common.na")}</span>
            ),
          },
        ]),
    {
      id: "role",
      header: t("admin.users.col.role"),
      sortable: true,
      cell: (user) => <RoleBadge user={user} />,
    },
    ...(actor.isSuperAdmin
      ? [
          {
            id: "company",
            header: t("admin.users.col.company"),
            sortable: true,
            cell: (user: User) => companyName(user.companyId),
          },
        ]
      : []),
    {
      id: "limit",
      header: t("admin.users.col.limit"),
      sortable: true,
      align: "end",
      className: "whitespace-normal",
      cell: (user) =>
        user.orderLimit === null ? (
          <span className="whitespace-nowrap text-fg-muted">{t("admin.users.noLimit")}</span>
        ) : (
          <Money value={user.orderLimit} className="whitespace-nowrap" />
        ),
    },
    {
      id: "status",
      header: t("admin.users.col.status"),
      sortable: true,
      cell: (user) => (
        <Badge tone={user.isActive ? "success" : "neutral"} dot>
          {user.isActive ? t("admin.users.active") : t("admin.users.inactive")}
        </Badge>
      ),
    },
    {
      id: "lastLogin",
      header: t("admin.users.col.lastLogin"),
      sortable: true,
      cell: (user) =>
        user.lastLoginAt ? (
          <time
            dateTime={user.lastLoginAt}
            title={formatDateTime(user.lastLoginAt)}
            className="whitespace-nowrap text-fg-muted"
          >
            {formatRelative(user.lastLoginAt)}
          </time>
        ) : (
          <span className="text-fg-subtle">{t("admin.users.never")}</span>
        ),
    },
    {
      id: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      align: "end",
      // Keeps the visually hidden header inside the scroll container.
      className: "relative",
      cell: (user) => (
        <UserActionsMenu
          user={user}
          canManage={canManageUser(actor, user)}
          onEdit={() => openForm(user)}
          onResetPassword={() => ask("reset", user)}
          onToggleActive={() => (user.isActive ? ask("deactivate", user) : activate(user))}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("admin.users.title")}
        description={
          actor.isSuperAdmin ? t("admin.users.descriptionAll") : t("admin.users.description")
        }
        actions={
          <Button onClick={() => openForm(null)} icon={<UserPlus aria-hidden="true" />}>
            {t("admin.users.invite")}
          </Button>
        }
      />

      <UserStats total={rows.length} active={activeCount} />

      <ListToolbar
        search={
          <SearchField
            label={t("admin.users.searchLabel")}
            placeholder={t("admin.users.searchPlaceholder")}
            value={data.query.q}
            onChange={(q) => data.setQuery({ q })}
          />
        }
        filters={
          <>
            <Select
              selectSize="sm"
              aria-label={t("admin.users.filterRole")}
              value={data.query.role}
              onValueChange={(role) => data.setQuery({ role })}
              className="w-40"
              options={[
                { value: "", label: t("admin.users.allRoles") },
                ...ROLE_FILTERS.filter(
                  (role) => role && (role !== "superAdmin" || actor.isSuperAdmin)
                ).map((role) => ({
                  value: role,
                  label: t(`account.role.${role as Exclude<typeof role, "">}`),
                })),
              ]}
            />
            <Select
              selectSize="sm"
              aria-label={t("admin.users.filterStatus")}
              value={data.query.status}
              onValueChange={(status) => data.setQuery({ status })}
              className="w-36"
              options={[
                { value: "", label: t("admin.users.allStatuses") },
                { value: "active", label: t("admin.users.active") },
                { value: "inactive", label: t("admin.users.inactive") },
              ]}
            />
            {actor.isSuperAdmin && (
              <Select
                selectSize="sm"
                aria-label={t("admin.users.filterCompany")}
                value={data.query.company}
                onValueChange={(company) => data.setQuery({ company })}
                className="w-48"
                options={[
                  { value: "", label: t("admin.users.allCompanies") },
                  ...companies.map((company) => ({ value: company.id, label: company.name })),
                ]}
              />
            )}
            {data.hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={() => data.reset()}>
                {t("common.clearAll")}
              </Button>
            )}
          </>
        }
      />
      <p className="sr-only" aria-live="polite">
        {t("admin.users.resultCount", { count: data.total })}
      </p>

      {selectedUsers.length > 0 && (
        <div
          role="region"
          aria-label={t("admin.users.bulkLabel")}
          className="mb-3 flex animate-fade-in flex-wrap items-center gap-2 rounded-xl border border-primary/30 bg-primary-soft/50 px-4 py-2.5"
        >
          <p className="me-auto text-sm font-medium text-fg">
            {t("common.selected", { count: selectedUsers.length })}
          </p>
          <Button
            size="sm"
            variant="secondary"
            icon={<UserCheck aria-hidden="true" />}
            onClick={() => ask("bulkActivate")}
          >
            {t("admin.users.activate")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<UserX aria-hidden="true" />}
            onClick={() => ask("bulkDeactivate")}
            className="text-danger"
          >
            {t("admin.users.deactivate")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            {t("admin.users.clearSelection")}
          </Button>
        </div>
      )}

      <DataTable
        caption={t("admin.users.caption")}
        columns={columns}
        rows={data.rows}
        getRowId={(user) => user.id}
        sort={data.sort}
        onSort={data.toggleSort}
        selection={{ selected, onChange: setSelected }}
        empty={
          rows.length === 0 ? (
            <EmptyState
              icon={<Users />}
              title={t("admin.users.emptyTitle")}
              description={t("admin.users.emptyBody")}
              action={
                <Button onClick={() => openForm(null)} icon={<UserPlus aria-hidden="true" />}>
                  {t("admin.users.invite")}
                </Button>
              }
            />
          ) : (
            <EmptyState
              compact
              icon={<SearchX />}
              title={t("table.noMatches")}
              action={
                <Button variant="secondary" onClick={() => data.reset()}>
                  {t("common.clearAll")}
                </Button>
              }
            />
          )
        }
      />
      <Pagination
        className="mt-4"
        page={data.page}
        pageSize={data.pageSize}
        total={data.total}
        onPageChange={data.setPage}
        onPageSizeChange={data.setPageSize}
        pageSizeOptions={[10, 25, 50]}
      />

      <UserFormDialog
        key={form.key}
        open={form.open}
        onClose={closeForm}
        actor={actor}
        user={form.user}
        companies={companies}
        onCreated={(user, password) => {
          closeForm();
          toast.success(t("admin.users.created", { name: user.name }));
          setTemp({ open: true, user, password, reason: "created" });
        }}
        onSaved={(user) => {
          closeForm();
          toast.success(t("admin.users.saved", { name: user.name }));
        }}
      />
      <TempPasswordDialog
        open={temp.open}
        onClose={() => setTemp((current) => ({ ...current, open: false }))}
        user={temp.user}
        password={temp.password}
        reason={temp.reason}
      />
      <ConfirmDialog
        open={confirm.open}
        onClose={closeConfirm}
        onConfirm={() => void runConfirm()}
        loading={busy}
        tone={confirmText.tone}
        title={confirmText.title}
        description={confirmText.body}
        confirmLabel={confirmText.label}
      />
    </>
  );
}
