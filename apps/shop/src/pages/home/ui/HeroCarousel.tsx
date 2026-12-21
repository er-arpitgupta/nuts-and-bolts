import { useEffect, useId, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { Trans, useI18n } from "@nb/platform/i18n";
import { Badge, RemoteImg, buttonVariants } from "@nb/ui";
import { track } from "@/entities/analytics";
import type { RetailProduct } from "@/entities/product";
import { useSwipe } from "@/shared/lib/useSwipe";
import type { HeroSlideId } from "../model/home";
import "./hero.css";

/** Time each slide stays while the carousel plays. */
const INTERVAL_MS = 7000;

export interface HeroSlide {
  id: HeroSlideId;
  href: string;
  /** Up to three products pictured on the slide. */
  products: RetailProduct[];
  /** Values for the slide's texts (e.g. the deals slide's best saving). */
  values?: Record<string, string | number>;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

const TONE: Record<HeroSlideId, string> = {
  editorial: "from-primary-soft via-surface to-accent-soft",
  deals: "from-danger-soft via-surface to-primary-soft",
  tech: "from-info-soft via-surface to-primary-soft",
  beauty: "from-accent-soft via-surface to-primary-soft",
};

function Collage({ products, eager }: { products: RetailProduct[]; eager: boolean }) {
  const [main, ...rest] = products;
  if (!main) return null;
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-[5/4] w-full max-w-md lg:max-w-none">
      <div className="absolute inset-[6%_14%_6%_6%] overflow-hidden rounded-3xl border border-border bg-surface shadow-raised">
        <RemoteImg
          src={main.thumbnail}
          alt=""
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "low"}
          className="size-full object-contain p-6 mix-blend-multiply dark:mix-blend-normal"
        />
      </div>
      {rest.map((product, index) => (
        <div
          key={product.id}
          className={cn(
            "absolute w-[34%] animate-[hero-float_7s_ease-in-out_infinite] overflow-hidden rounded-2xl border border-border bg-surface p-2 shadow-pop",
            index === 0 ? "end-0 top-[8%]" : "end-[4%] bottom-[4%]"
          )}
          style={{ animationDelay: `${index * -3}s` }}
        >
          <RemoteImg
            src={product.thumbnail}
            alt=""
            loading={eager ? "eager" : "lazy"}
            className="aspect-square w-full object-contain mix-blend-multiply dark:mix-blend-normal"
          />
        </div>
      ))}
    </div>
  );
}

/**
 * Campaign carousel (WAI-ARIA carousel pattern): plays automatically, pauses while hovered or
 * focused and with the pause button, never plays by itself when the shopper prefers reduced
 * motion. Previous/next buttons, slide dots and swipe change slides; only the visible slide can be
 * reached with the keyboard.
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const { t } = useI18n();
  const id = useId();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const count = slides.length;
  const current = Math.min(index, Math.max(count - 1, 0));
  const running = playing && !hovered && !focused && count > 1;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setIndex((value) => (value + 1) % count), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [running, current, count]);

  const go = (next: number) => setIndex((next + count) % count);
  const swipe = useSwipe({ onNext: () => go(current + 1), onPrevious: () => go(current - 1) });
  const title = (slide: HeroSlide) =>
    t(`home.hero.${slide.id}.title`, slide.values).replace(/<\/?\w+>/g, "");

  if (!count) return null;

  return (
    <section
      aria-roledescription={t("home.hero.roleDescription")}
      aria-label={t("home.hero.label")}
      className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface shadow-card"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <div
        className="grid touch-pan-y [&>*]:col-start-1 [&>*]:row-start-1"
        aria-live={running ? "off" : "polite"}
        id={`${id}-slides`}
        {...swipe}
      >
        {slides.map((slide, slideIndex) => {
          const active = slideIndex === current;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription={t("home.hero.slideRole")}
              aria-label={t("home.hero.slide", { index: slideIndex + 1, total: count })}
              aria-hidden={!active}
              inert={!active}
              className={cn(
                "relative bg-linear-to-br transition-opacity duration-700 ease-out",
                TONE[slide.id],
                active ? "z-10 opacity-100" : "opacity-0"
              )}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -end-24 -top-32 -z-10 size-96 animate-[hero-drift_20s_ease-in-out_infinite] rounded-full bg-primary/10 blur-3xl"
              />
              <div className="grid items-center gap-8 px-6 pt-8 pb-16 sm:px-10 sm:pt-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12 lg:px-14 lg:pt-14 lg:pb-20">
                <div className={cn(active && "animate-fade-up")}>
                  <Badge tone="primary" className="mb-4 py-1">
                    {t(`home.hero.${slide.id}.eyebrow`)}
                  </Badge>
                  <h2 className="text-3xl leading-[1.1] font-semibold tracking-tight text-fg sm:text-4xl lg:text-5xl">
                    <Trans
                      k={`home.hero.${slide.id}.title`}
                      values={slide.values}
                      tags={{ em: (children) => <span className="text-primary">{children}</span> }}
                    />
                  </h2>
                  <p className="mt-4 max-w-xl text-base text-fg-muted sm:text-lg">
                    {t(`home.hero.${slide.id}.body`, slide.values)}
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link
                      to={slide.href}
                      onClick={() =>
                        track("select_promotion", { promotion: slide.id, position: slideIndex + 1 })
                      }
                      className={buttonVariants({ size: "lg", className: "max-sm:w-full" })}
                    >
                      {t(`home.hero.${slide.id}.cta`)}
                      <ArrowRight className="flip-rtl" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/products"
                      className={buttonVariants({
                        size: "lg",
                        variant: "secondary",
                        className: "max-sm:w-full",
                      })}
                    >
                      {t("home.hero.shopAll")}
                    </Link>
                  </div>
                </div>
                <Collage products={slide.products} eager={slideIndex === 0} />
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 px-4 pb-4 sm:px-10 lg:px-14">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              aria-label={playing ? t("home.hero.pause") : t("home.hero.play")}
              title={playing ? t("home.hero.pause") : t("home.hero.play")}
              className="grid size-9 cursor-pointer place-items-center rounded-full border border-border bg-surface/90 text-fg shadow-xs backdrop-blur hover:bg-surface"
            >
              {playing ? (
                <Pause className="size-4" aria-hidden="true" />
              ) : (
                <Play className="size-4" aria-hidden="true" />
              )}
            </button>
            <ul className="flex items-center gap-1 px-1" aria-label={t("home.hero.choose")}>
              {slides.map((slide, slideIndex) => (
                <li key={slide.id}>
                  <button
                    type="button"
                    onClick={() => go(slideIndex)}
                    aria-controls={`${id}-slides`}
                    aria-current={slideIndex === current ? "true" : undefined}
                    aria-label={t("home.hero.goTo", { index: slideIndex + 1, title: title(slide) })}
                    className="group grid h-9 min-w-6 cursor-pointer place-items-center px-1"
                  >
                    <span
                      className={cn(
                        "relative block h-2 overflow-hidden rounded-full bg-fg-subtle transition-[width] duration-300",
                        slideIndex === current
                          ? "w-8 bg-fg-subtle/40"
                          : "w-2 group-hover:bg-fg-muted"
                      )}
                    >
                      {slideIndex === current && (
                        <span
                          key={`${current}-${running}`}
                          className={cn(
                            "absolute inset-0 origin-left rounded-full bg-primary rtl:origin-right",
                            running ? "animate-[hero-progress_7s_linear_forwards]" : ""
                          )}
                        />
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => go(current - 1)}
              aria-label={t("home.hero.previous")}
              aria-controls={`${id}-slides`}
              className="grid size-9 cursor-pointer place-items-center rounded-full border border-border bg-surface/90 text-fg shadow-xs backdrop-blur hover:bg-surface"
            >
              <ChevronLeft className="size-4 flip-rtl" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(current + 1)}
              aria-label={t("home.hero.next")}
              aria-controls={`${id}-slides`}
              className="grid size-9 cursor-pointer place-items-center rounded-full border border-border bg-surface/90 text-fg shadow-xs backdrop-blur hover:bg-surface"
            >
              <ChevronRight className="size-4 flip-rtl" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
