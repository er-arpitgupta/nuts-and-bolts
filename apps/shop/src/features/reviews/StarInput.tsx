import { useId, useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";

/**
 * 1–5 star rating input: a native radio group (arrow keys change the rating) drawn as stars, with
 * a hover preview for pointer users.
 */
export function StarInput({
  value,
  onChange,
  invalid = false,
  describedBy,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  invalid?: boolean;
  describedBy?: string;
  label: string;
}) {
  const { t } = useI18n();
  const name = useId();
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset aria-describedby={describedBy}>
      <legend className="mb-1.5 text-sm font-medium text-fg">
        {label}
        <span className="ms-0.5 text-danger" aria-hidden="true">
          *
        </span>
      </legend>
      <div className="flex items-center gap-1" onPointerLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <label key={star} className="cursor-pointer" onPointerEnter={() => setHover(star)}>
            <input
              type="radio"
              name={name}
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              className="peer sr-only"
            />
            <Star
              aria-hidden="true"
              className={cn(
                "size-8 rounded transition-[color,transform] duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring hover:scale-110",
                star <= shown ? "fill-amber-400 text-amber-400" : "text-border-strong",
                invalid && !value && "text-danger/50"
              )}
            />
            <span className="sr-only">{t("reviews.stars", { count: star })}</span>
          </label>
        ))}
        {value > 0 && (
          <span className="ms-2 text-sm text-fg-muted">
            {t(`reviews.ratingWord.${value as 1 | 2 | 3 | 4 | 5}`)}
          </span>
        )}
      </div>
    </fieldset>
  );
}
