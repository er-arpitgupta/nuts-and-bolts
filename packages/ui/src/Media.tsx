import { useState, type CSSProperties, type ImgHTMLAttributes } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { mirrorImageUrl, originalImageUrl } from "@nb/platform/lib/image-url";
import { useI18n } from "@nb/platform/i18n";
import type { CurrencyCode } from "@nb/platform/lib/money";

/** A USD amount in the user's display currency and locale. */
export function Money({
  value,
  className,
  compact,
  currency,
}: {
  value: number;
  className?: string;
  compact?: boolean;
  currency?: CurrencyCode;
}) {
  const { formatMoney } = useI18n();
  return (
    <span className={cn("tabular-nums", className)}>
      {formatMoney(value, { compact, currency })}
    </span>
  );
}

/**
 * A product image from the CDN, loaded from the site's mirror when it has one (see
 * `shared/lib/image-url.ts`). If the mirrored copy fails, it retries once from the CDN; only then
 * is `onError` called. Use this instead of `<img>` for any catalogue or order image.
 */
export function RemoteImg({
  src: source,
  alt,
  onError,
  decoding = "async",
  ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
  /** The mirrored URL that failed; from then on the original CDN address is used. */
  const [failedMirror, setFailedMirror] = useState<string | null>(null);
  const mirrored = mirrorImageUrl(source);
  const original = originalImageUrl(mirrored);
  const src = failedMirror === mirrored && original ? original : mirrored;
  return (
    <img
      alt={alt}
      decoding={decoding}
      {...props}
      src={src || undefined}
      onError={(event) => {
        if (original && failedMirror !== mirrored) {
          setFailedMirror(mirrored);
          return;
        }
        onError?.(event);
      }}
    />
  );
}

/**
 * Image with a neutral placeholder while loading and an icon if it fails. The image paints as soon
 * as its data arrives (no fade-in delay). `placeholderSrc` shows an already-downloaded low-res
 * version (e.g. the card thumbnail) until the full image is ready. `transitionName` sets a
 * view-transition-name on the frame so the picture can morph between pages.
 */
export function Img({
  className,
  imgClassName,
  transitionName,
  placeholderSrc,
  alt,
  loading = "lazy",
  onLoad,
  onError,
  ...props
}: ImgHTMLAttributes<HTMLImageElement> & {
  imgClassName?: string;
  transitionName?: string;
  placeholderSrc?: string;
}) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const style: CSSProperties | undefined = transitionName
    ? { viewTransitionName: transitionName }
    : undefined;
  const placeholder = placeholderSrc && placeholderSrc !== props.src ? placeholderSrc : undefined;
  const showPlaceholder = placeholder && status !== "loaded";
  return (
    <div
      style={style}
      className={cn(
        "relative overflow-hidden bg-surface-2",
        status === "loading" && !placeholder && "skeleton rounded-none",
        className
      )}
    >
      {showPlaceholder && (
        <RemoteImg
          src={placeholder}
          alt=""
          aria-hidden="true"
          className={cn("absolute inset-0 size-full object-contain", imgClassName)}
        />
      )}
      {status === "error" && !placeholder ? (
        <div
          className="absolute inset-0 grid place-items-center text-fg-subtle"
          role="img"
          aria-label={alt}
        >
          <ImageOff className="size-6" aria-hidden="true" />
        </div>
      ) : (
        <RemoteImg
          alt={alt}
          loading={loading}
          {...props}
          onLoad={(event) => {
            setStatus("loaded");
            onLoad?.(event);
          }}
          onError={(event) => {
            setStatus("error");
            onError?.(event);
          }}
          className={cn(
            "relative size-full object-contain",
            status === "error" && "invisible",
            imgClassName
          )}
        />
      )}
    </div>
  );
}
