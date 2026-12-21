import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, Expand, ZoomIn } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useMediaQuery } from "@nb/platform/hooks/useMediaQuery";
import { prefetchImage } from "@nb/platform/lib/image-prefetch";
import { RemoteImg } from "@nb/ui";
import { ProductBadges, ProductImage, type RetailProduct } from "@/entities/product";
import { useSwipe } from "@/shared/lib/useSwipe";
import { ImageViewer } from "./ImageViewer";

const navButton =
  "absolute top-1/2 z-10 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-border bg-surface/90 text-fg shadow-card backdrop-blur transition-opacity hover:bg-surface focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100";

/**
 * Main image (morphs from the product card) with thumbnails. With a mouse the image zooms towards
 * the pointer; on touch screens it swipes. Any image opens the full-screen viewer. Arrow keys move
 * between thumbnails.
 *
 * Loading order: the card thumbnail (already downloaded) shows at once while the full image
 * loads; switching images keeps the last loaded picture until the next one is ready; thumbnails
 * and neighbouring images load after the main image, at low priority.
 */
export function ProductGallery({ product }: { product: RetailProduct }) {
  const { t, formatNumber } = useI18n();
  const images = useMemo(
    () => (product.images.length ? product.images : [product.thumbnail]),
    [product.images, product.thumbnail]
  );
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [viewer, setViewer] = useState(false);
  /** Last full image that finished loading (the placeholder for the next one). */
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
  const swipe = useSwipe({ onNext: () => select(index + 1), onPrevious: () => select(index - 1) });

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
    <div
      className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-40 lg:self-start"
      role="group"
      aria-label={t("product.gallery.label")}
    >
      <div
        className={cn(
          "group relative touch-pan-y overflow-hidden rounded-2xl border border-border bg-surface-2",
          canHover && "cursor-zoom-in"
        )}
        onPointerMove={canHover ? onPointerMove : undefined}
        onPointerLeave={() => setZoom(null)}
        {...swipe}
      >
        <button
          type="button"
          onClick={() => setViewer(true)}
          className="block w-full cursor-[inherit] focus-visible:outline-offset-[-4px]"
          aria-label={t("product.gallery.open", { index: index + 1, total: count })}
          aria-haspopup="dialog"
        >
          <span
            className="block transition-transform duration-200 ease-out"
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
          </span>
        </button>
        <ProductBadges
          product={product}
          max={3}
          className="pointer-events-none absolute start-3 top-3"
        />
        {count > 1 && (
          <>
            <button
              type="button"
              className={cn(navButton, "start-3")}
              onClick={() => select(index - 1)}
              aria-label={t("product.gallery.previous")}
            >
              <ChevronLeft className="size-4 flip-rtl" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={cn(navButton, "end-3")}
              onClick={() => select(index + 1)}
              aria-label={t("product.gallery.next")}
            >
              <ChevronRight className="size-4 flip-rtl" aria-hidden="true" />
            </button>
            <span
              className="pointer-events-none absolute start-3 bottom-3 rounded-full bg-surface/90 px-2 py-0.5 text-xs font-medium text-fg-muted tabular-nums shadow-xs backdrop-blur lg:hidden"
              aria-hidden="true"
            >
              {formatNumber(index + 1)} / {formatNumber(count)}
            </span>
          </>
        )}
        <span
          className="pointer-events-none absolute end-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-2.5 py-1 text-xs text-fg-muted shadow-xs backdrop-blur transition-opacity group-hover:opacity-0"
          aria-hidden="true"
        >
          {canHover ? <ZoomIn className="size-3.5" /> : <Expand className="size-3.5" />}
          {canHover
            ? t("product.gallery.zoomHint")
            : t("product.gallery.counter", { index: index + 1, total: count })}
        </span>
      </div>

      {count > 1 && (
        <ul
          ref={thumbnails}
          className="scrollbar-none flex gap-2 overflow-x-auto p-0.5"
          aria-label={t("product.gallery.thumbnails")}
        >
          {images.map((src, imageIndex) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => select(imageIndex)}
                onKeyDown={onThumbnailKeyDown}
                aria-pressed={imageIndex === index}
                aria-label={t("product.gallery.show", { index: imageIndex + 1, total: count })}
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

      <ImageViewer
        product={product}
        images={images}
        index={index}
        onIndexChange={setIndex}
        open={viewer}
        onClose={() => setViewer(false)}
      />
    </div>
  );
}
