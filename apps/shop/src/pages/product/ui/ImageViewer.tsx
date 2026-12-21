import { useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, RemoteImg } from "@nb/ui";
import { ProductImage, type RetailProduct } from "@/entities/product";
import { useSwipe } from "@/shared/lib/useSwipe";

const DOUBLE_TAP_MS = 300;

/**
 * Full-screen image viewer: swipe or arrow keys between images, double-tap (or the zoom button)
 * to zoom, then move the pointer or drag to look around.
 */
export function ImageViewer({
  product,
  images,
  index,
  onIndexChange,
  open,
  onClose,
}: {
  product: RetailProduct;
  images: readonly string[];
  index: number;
  onIndexChange: (index: number) => void;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const lastTap = useRef(0);
  const count = images.length;
  const current = images[index] ?? product.thumbnail;

  const go = (step: number) => {
    setZoomed(false);
    onIndexChange((index + step + count) % count);
  };
  const swipe = useSwipe({
    onNext: () => !zoomed && count > 1 && go(1),
    onPrevious: () => !zoomed && count > 1 && go(-1),
  });

  const pointAt = (event: MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(Math.max(((event.clientX - rect.left) / rect.width) * 100, 0), 100),
      y: Math.min(Math.max(((event.clientY - rect.top) / rect.height) * 100, 0), 100),
    };
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (count < 2) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if (event.key === "ArrowRight") go(rtl ? -1 : 1);
    else if (event.key === "ArrowLeft") go(rtl ? 1 : -1);
    else return;
    event.preventDefault();
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        setZoomed(false);
        onClose();
      }}
      size="xl"
      title={t("product.gallery.viewerTitle", { name: product.title })}
      className="max-sm:m-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:rounded-none"
      bodyClassName="flex flex-col gap-3 p-3 sm:p-5"
      headerExtra={
        <Button
          variant="ghost"
          size="icon-sm"
          aria-pressed={zoomed}
          aria-label={zoomed ? t("product.gallery.zoomOut") : t("product.gallery.zoomIn")}
          title={zoomed ? t("product.gallery.zoomOut") : t("product.gallery.zoomIn")}
          onClick={() => {
            setOrigin({ x: 50, y: 50 });
            setZoomed((value) => !value);
          }}
        >
          {zoomed ? <ZoomOut aria-hidden="true" /> : <ZoomIn aria-hidden="true" />}
        </Button>
      }
    >
      {/* Arrow keys pressed on any control inside the viewer move between images. */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div className="flex min-h-0 flex-1 flex-col gap-3" onKeyDown={onKeyDown}>
        <div
          className={cn(
            "relative min-h-0 flex-1 overflow-hidden rounded-xl bg-surface-2",
            zoomed ? "cursor-zoom-out touch-none" : "cursor-zoom-in touch-pan-y"
          )}
          {...swipe}
          onPointerMove={(event) => {
            if (zoomed) setOrigin(pointAt(event));
          }}
          onPointerUp={(event) => {
            swipe.onPointerUp(event);
            if (event.pointerType === "mouse") return;
            const now = event.timeStamp;
            if (now - lastTap.current < DOUBLE_TAP_MS) {
              setOrigin(pointAt(event));
              setZoomed((value) => !value);
              lastTap.current = 0;
            } else lastTap.current = now;
          }}
          onDoubleClick={(event) => {
            setOrigin(pointAt(event));
            setZoomed((value) => !value);
          }}
        >
          <div
            className="mx-auto h-full max-h-[70dvh] max-w-[70dvh] transition-transform duration-200 ease-out max-sm:max-h-none"
            style={{
              transform: zoomed ? "scale(2.5)" : undefined,
              transformOrigin: `${origin.x}% ${origin.y}%`,
            }}
          >
            <ProductImage
              key={current}
              product={product}
              src={current}
              placeholderSrc={index === 0 ? product.thumbnail : undefined}
              className="rounded-none bg-transparent"
            />
          </div>
          {count > 1 && !zoomed && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t("product.gallery.previous")}
                className="absolute start-2 top-1/2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-border bg-surface/90 text-fg shadow-card"
              >
                <ChevronLeft className="size-5 flip-rtl" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t("product.gallery.next")}
                className="absolute end-2 top-1/2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-border bg-surface/90 text-fg shadow-card"
              >
                <ChevronRight className="size-5 flip-rtl" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        <p className="text-center text-sm text-fg-muted" aria-live="polite">
          {t("product.gallery.counter", { index: index + 1, total: count })}
          <span className="sm:hidden"> · {t("product.gallery.swipeHint")}</span>
        </p>
        {count > 1 && (
          <ul className="scrollbar-none flex justify-center gap-2 overflow-x-auto p-0.5">
            {images.map((src, imageIndex) => (
              <li key={src} className="shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setZoomed(false);
                    onIndexChange(imageIndex);
                  }}
                  aria-pressed={imageIndex === index}
                  aria-label={t("product.gallery.show", { index: imageIndex + 1, total: count })}
                  className={cn(
                    "block size-14 cursor-pointer overflow-hidden rounded-lg border-2 bg-surface-2 p-0.5",
                    imageIndex === index ? "border-primary" : "border-transparent"
                  )}
                >
                  <RemoteImg
                    src={imageIndex === 0 ? product.thumbnail : src}
                    alt=""
                    loading="lazy"
                    className="size-full object-contain mix-blend-multiply dark:mix-blend-normal"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}
