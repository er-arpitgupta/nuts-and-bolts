import type { ReactNode } from "react";
import { UserCheck, Users, UserX } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Card } from "@nb/ui";

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone: string;
}) {
  const { formatNumber } = useI18n();
  return (
    <Card className="flex items-center gap-3 p-3.5 sm:gap-4 sm:p-5">
      <span
        className={cn(
          "hidden size-10 shrink-0 place-items-center rounded-xl sm:grid [&_svg]:size-5",
          tone
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs text-fg-muted sm:text-sm">{label}</p>
        <p className="mt-0.5 text-xl font-semibold tracking-tight text-fg tabular-nums sm:text-2xl">
          {formatNumber(value)}
        </p>
      </div>
    </Card>
  );
}

/** Total, active and deactivated users (three columns, also on phones). */
export function UserStats({ total, active }: { total: number; active: number }) {
  const { t } = useI18n();
  return (
    <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
      <StatCard
        label={t("admin.users.stats.total")}
        value={total}
        icon={<Users />}
        tone="bg-primary-soft text-primary-soft-fg"
      />
      <StatCard
        label={t("admin.users.stats.active")}
        value={active}
        icon={<UserCheck />}
        tone="bg-success-soft text-success"
      />
      <StatCard
        label={t("admin.users.stats.inactive")}
        value={total - active}
        icon={<UserX />}
        tone="bg-surface-2 text-fg-muted"
      />
    </div>
  );
}
