import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useMediaQuery } from "@nb/platform/hooks/useMediaQuery";
import { prefetchImage } from "@nb/platform/lib/image-prefetch";
import { RemoteImg } from "@nb/ui";
import { ProductImage, type Product } from "@/entities/product";

const navButton =
  "absolute top-1/2 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-border bg-surface/90 text-fg shadow-card backdrop-blur transition-opacity hover:bg-surface focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100";

/**
 * Main image (morphs from the product card) with thumbnails. Arrow keys move between thumbnails;
 * with a mouse, the image zooms towards the pointer.
 *
 * Loading order: the card thumbnail (already downloaded) shows at once while the full image loads;
 * switching images keeps the last loaded picture until the next one is ready; the thumbnail strip
 * and the neighbouring images load only after the main image, at low priority.
 */
export function ProductGallery({ product }: { product: Product }) {
  const { t, formatNumber } = useI18n();
  const images = useMemo(
    () => (product.images.length ? product.images : [product.thumbnail]),
    [product.images, product.thumbnail]
  );
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  /** Last full image that finished loading (shown as the placeholder for the next one). */
  const [lastLoaded, setLastLoaded] = useState<string | null>(null);
  const [mainSettled, setMainSettled] = useState(false);
  const canHover = useMediaQuery("(hover: hover) and (pointer: fine)");
  const thumbnails = useRef<HTMLUListElement>(null);
  const count = images.length;
  const current = images[index]!;
  const placeholder = lastLoaded ?? (index === 0 ? product.thumbnail : undefined);

  useEffect(() => {
    if (!mainSettled || count < 2) return;
    prefetchImage(images[(index + 1) % count]);
    prefetchImage(images[(index - 1 + count) % count]);
  }, [mainSettled, index, count, images]);

  const select = (next: number, focus = false) => {
    const target = (next + count) % count;
    setIndex(target);
    if (focus) thumbnails.current?.querySelectorAll<HTMLButtonElement>("button")[target]?.focus();
  };

  const onThumbnailKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[
      event.key
    ];
    if (step !== undefined) {
      event.preventDefault();
      select(index + step, true);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      select(event.key === "Home" ? 0 : count - 1, true);
    }
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    setZoom({
      x: Math.min(Math.max(((event.clientX - rect.left) / rect.width) * 100, 0), 100),
      y: Math.min(Math.max(((event.clientY - rect.top) / rect.height) * 100, 0), 100),
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-40 lg:self-start">
      <div
        className={cn(
          "group relative overflow-hidden rounded-2xl border border-border bg-surface-2",
          canHover && "cursor-zoom-in"
        )}
        onPointerMove={canHover ? onPointerMove : undefined}
        onPointerLeave={() => setZoom(null)}
      >
        <div
          className="transition-transform duration-200 ease-out"
          style={
            zoom ? { transform: "scale(2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined
          }
        >
          <ProductImage
            key={current}
            product={product}
            src={current}
            placeholderSrc={placeholder}
            onLoad={() => {
              setLastLoaded(current);
              setMainSettled(true);
            }}
            onError={() => setMainSettled(true)}
            morph
            priority
            className="rounded-none bg-transparent"
          />
        </div>
        {count > 1 && (
          <>
            <button
              type="button"
              className={cn(navButton, "start-3")}
              onClick={() => select(index - 1)}
              aria-label={t("product.previousImage")}
            >
              <ChevronLeft className="size-4 flip-rtl" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={cn(navButton, "end-3")}
              onClick={() => select(index + 1)}
              aria-label={t("product.nextImage")}
            >
              <ChevronRight className="size-4 flip-rtl" aria-hidden="true" />
            </button>
            <span
              className="absolute start-3 bottom-3 rounded-full bg-surface/90 px-2 py-0.5 text-xs font-medium text-fg-muted tabular-nums shadow-xs backdrop-blur lg:hidden"
              aria-hidden="true"
            >
              {formatNumber(index + 1)} / {formatNumber(count)}
            </span>
          </>
        )}
        {canHover && (
          <span
            className="pointer-events-none absolute end-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-2.5 py-1 text-xs text-fg-muted shadow-xs backdrop-blur transition-opacity group-hover:opacity-0"
            aria-hidden="true"
          >
            <ZoomIn className="size-3.5" />
            {t("product.zoomHint")}
          </span>
        )}
      </div>

      {count > 1 && (
        <ul
          ref={thumbnails}
          className="scrollbar-none flex gap-2 overflow-x-auto p-0.5"
          aria-label={t("product.gallery")}
        >
          {images.map((src, imageIndex) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => select(imageIndex)}
                onKeyDown={onThumbnailKeyDown}
                aria-pressed={imageIndex === index}
                aria-label={t("product.showImage", { index: imageIndex + 1, total: count })}
                tabIndex={imageIndex === index ? 0 : -1}
                className={cn(
                  "block size-16 cursor-pointer overflow-hidden rounded-xl border-2 bg-surface-2 p-1 transition-colors sm:size-20",
                  imageIndex === index
                    ? "border-primary"
                    : "border-transparent hover:border-border-strong"
                )}
              >
                {mainSettled && (
                  <RemoteImg
                    // The first picture has a small thumbnail; the others only exist full-size.
                    src={imageIndex === 0 ? product.thumbnail : src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    fetchPriority="low"
                    className="size-full object-contain mix-blend-multiply dark:mix-blend-normal"
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
