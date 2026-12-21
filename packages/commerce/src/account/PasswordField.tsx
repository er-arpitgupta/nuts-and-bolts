import { useState } from "react";
import { Check, Circle, Eye, EyeOff } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Input, type InputProps } from "@nb/ui";
import { PASSWORD_MIN_LENGTH, passwordStrength } from "./validation";

/** Password input with a show/hide toggle (use inside <Field>). */
export function PasswordInput({ className, ...props }: Omit<InputProps, "type" | "endAdornment">) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      className={className}
      endAdornment={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? t("common.hidePassword") : t("common.showPassword")}
          aria-pressed={visible}
          className="grid size-8 cursor-pointer place-items-center rounded-md text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg"
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}

const LEVEL_TONE = ["bg-danger", "bg-danger", "bg-warning", "bg-success", "bg-success"] as const;
const LEVEL_KEYS = [
  "auth.password.level0",
  "auth.password.level1",
  "auth.password.level2",
  "auth.password.level3",
  "auth.password.level4",
] as const;

/** Four-segment strength meter plus the password policy as a live checklist. */
export function PasswordStrength({
  password,
  showPolicy = true,
  className,
}: {
  password: string;
  showPolicy?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const score = passwordStrength(password);
  const policy = [
    {
      met: password.length >= PASSWORD_MIN_LENGTH,
      label: t("auth.password.policyLength", { count: PASSWORD_MIN_LENGTH }),
    },
    { met: /[A-Za-z]/.test(password) && /\d/.test(password), label: t("auth.password.policyMix") },
  ];
  const level = password ? t(LEVEL_KEYS[score] ?? LEVEL_KEYS[0]) : null;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-3">
        <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
          {[1, 2, 3, 4].map((step) => (
            <span
              key={step}
              className={cn(
                "h-1.5 rounded-full transition-colors duration-300",
                password && score >= step ? LEVEL_TONE[score] : "bg-surface-3"
              )}
            />
          ))}
        </div>
        <span className="min-w-16 text-end text-xs font-medium text-fg-muted" aria-live="polite">
          {level && <span className="sr-only">{t("auth.password.strength", { level })}</span>}
          <span aria-hidden="true">{level}</span>
        </span>
      </div>
      {showPolicy && (
        <ul
          className="flex flex-wrap gap-x-4 gap-y-1 text-xs"
          aria-label={t("auth.password.policyTitle")}
        >
          {policy.map((rule) => (
            <li
              key={rule.label}
              className={cn(
                "flex items-center gap-1.5 transition-colors",
                rule.met ? "text-success" : "text-fg-subtle"
              )}
            >
              {rule.met ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                <Circle className="size-3" aria-hidden="true" />
              )}
              {rule.label}
              <span className="sr-only">
                {rule.met ? t("auth.password.met") : t("auth.password.notMet")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
