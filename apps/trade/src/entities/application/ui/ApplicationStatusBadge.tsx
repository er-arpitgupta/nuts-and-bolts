import { useI18n } from "@nb/platform/i18n";
import { Badge } from "@nb/ui";
import type { ApplicationStatus } from "../model/types";

const TONE = { pending: "warning", approved: "success", rejected: "danger" } as const;

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const { t } = useI18n();
  return (
    <Badge tone={TONE[status]} dot>
      {t(`apply.status.${status}`)}
    </Badge>
  );
}
