import { useState } from "react";
import { Link } from "react-router";
import { Clock, MapPin, Phone } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Card, CardBody, CardHeader, Field, Select, toast } from "@nb/ui";
import { BRANCHES, findBranch, formatBranchAddress, isOpenNow } from "@nb/commerce/location";
import { updateProfile, type User } from "@/entities/user";
import { currentTime } from "../model/time";

/** Preferred pick-up branch (used as the default for "Pick up" at checkout and branch stock). */
export function BranchPreferenceCard({ user }: { user: User }) {
  const { t } = useI18n();
  const [now] = useState(currentTime);
  const branch = findBranch(user.preferredBranchId);
  const open = branch ? isOpenNow(branch, new Date(now)) : false;

  return (
    <Card>
      <CardHeader
        title={t("account.preferences.branchTitle")}
        description={t("account.preferences.branchDescription")}
      />
      <CardBody className="flex flex-col gap-4">
        <Field label={t("account.preferences.branch")}>
          <Select
            value={user.preferredBranchId ?? ""}
            onValueChange={(id) => {
              const value = id || null;
              updateProfile(user.id, { preferredBranchId: value });
              const next = findBranch(value);
              toast.success(
                next
                  ? t("account.preferences.branchSaved", { branch: next.name })
                  : t("account.preferences.branchCleared")
              );
            }}
            options={[
              { value: "", label: t("account.preferences.noBranch") },
              ...BRANCHES.map((item) => ({
                value: item.id,
                label: t("account.preferences.branchOption", {
                  name: item.name,
                  city: item.city,
                  region: item.region,
                }),
              })),
            ]}
          />
        </Field>
        {branch && (
          <div
            key={branch.id}
            className="flex animate-fade-in flex-col gap-2 rounded-xl border border-border bg-surface-2/50 p-4 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-fg">{branch.name}</p>
              <Badge tone={open ? "success" : "neutral"} dot>
                {open ? t("account.preferences.openNow") : t("account.preferences.closedNow")}
              </Badge>
            </div>
            <p className="flex items-start gap-2 text-fg-muted">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {formatBranchAddress(branch)}
            </p>
            <p className="flex items-center gap-2 text-fg-muted">
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              <a
                href={`tel:${branch.phone.replace(/[^\d+]/g, "")}`}
                className="tabular-nums hover:text-fg hover:underline"
              >
                {branch.phone}
              </a>
            </p>
            <Link
              to="/contact#branches"
              className="flex w-max items-center gap-2 font-medium text-primary hover:underline"
            >
              <Clock className="size-4 shrink-0" aria-hidden="true" />
              {t("account.preferences.branchHoursLink")}
            </Link>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
