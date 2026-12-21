import { useId } from "react";
import { Link } from "react-router";
import { Star } from "lucide-react";
import { Trans, useI18n } from "@nb/platform/i18n";
import { Button, Input } from "@nb/ui";
import { pointsToMoney } from "@/entities/cart";

/** Rewards points to redeem: 100 points = $1, at most half of the order. */
export function PointsField({
  signedIn,
  balance,
  maxPoints,
  value,
  onChange,
}: {
  signedIn: boolean;
  balance: number;
  /** Most points this order accepts. */
  maxPoints: number;
  value: number;
  onChange: (points: number) => void;
}) {
  const { t, formatMoney, formatNumber } = useI18n();
  const id = useId();
  const clamp = (raw: number) => Math.min(Math.max(Math.floor(raw) || 0, 0), maxPoints);

  return (
    <div className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
        <Star className="size-4 text-accent" aria-hidden="true" />
        {t("payments.points.title")}
      </h3>
      {!signedIn ? (
        <p className="text-sm text-fg-muted">
          <Trans
            k="payments.points.signIn"
            tags={{
              login: (children) => (
                <Link
                  to="/login?redirect=%2Fcheckout%3Fstep%3Dpayment"
                  className="font-semibold text-primary hover:underline"
                >
                  {children}
                </Link>
              ),
            }}
          />
        </p>
      ) : balance <= 0 ? (
        <p className="text-sm text-fg-muted">{t("payments.points.none")}</p>
      ) : (
        <>
          <p className="text-sm text-fg-muted">
            {t("payments.points.balance", {
              points: formatNumber(balance),
              value: formatMoney(pointsToMoney(balance)),
            })}
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={id} className="text-sm font-medium text-fg">
                {t("payments.points.use")}
              </label>
              <Input
                id={id}
                type="number"
                inputMode="numeric"
                min={0}
                max={maxPoints}
                step={100}
                value={value || ""}
                placeholder="0"
                onChange={(event) => onChange(clamp(Number(event.target.value)))}
                aria-describedby={`${id}-hint`}
                className="w-36 tabular-nums"
              />
            </div>
            <Button
              variant="secondary"
              onClick={() => onChange(maxPoints)}
              disabled={value === maxPoints}
            >
              {t("payments.points.useMax", { points: formatNumber(maxPoints) })}
            </Button>
            {value > 0 && (
              <Button variant="ghost" onClick={() => onChange(0)}>
                {t("common.clear")}
              </Button>
            )}
          </div>
          <p id={`${id}-hint`} className="text-xs text-fg-subtle">
            {t("payments.points.hint", { value: formatMoney(1) })}{" "}
            {t("payments.points.maxForOrder", { points: formatNumber(maxPoints) })}
            {value > 0 && <> · −{formatMoney(pointsToMoney(value))}</>}
          </p>
        </>
      )}
    </div>
  );
}
