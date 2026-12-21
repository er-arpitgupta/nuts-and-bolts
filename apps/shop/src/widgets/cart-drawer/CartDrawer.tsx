import { lazy, Suspense, useEffect, type ComponentType } from "react";
import { Link } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { useUiStore } from "@nb/platform/model/ui-store";
import { Dialog, Skeleton, buttonVariants } from "@nb/ui";
import { useCartCount, useCartStore } from "@/entities/cart";

interface PartProps {
  onClose: () => void;
}

/** The content can't be downloaded (offline): the cart page still works from the cache. */
function Unavailable({ onClose }: PartProps) {
  const { t } = useI18n();
  return (
    <div className="p-5">
      <Link to="/cart" onClick={onClose} className={buttonVariants({ variant: "secondary" })}>
        {t("cart.viewCart")}
      </Link>
    </div>
  );
}

const loadContent = () => import("./CartDrawerContent");
type ContentModule = Awaited<ReturnType<typeof loadContent>>;
const lazyPart = (
  pick: (module: ContentModule) => ComponentType<PartProps>,
  offline: ComponentType<PartProps>
) =>
  lazy(() =>
    loadContent().then(
      (module) => ({ default: pick(module) }),
      () => ({ default: offline })
    )
  );
const CartDrawerBody = lazyPart((module) => module.CartDrawerBody, Unavailable);
const CartDrawerFooter = lazyPart(
  (module) => module.CartDrawerFooter,
  () => null
);

function BodySkeleton() {
  return (
    <div className="flex flex-col gap-5 px-5 py-4" aria-hidden="true">
      {[0, 1].map((index) => (
        <div key={index} className="flex gap-3">
          <Skeleton className="size-16 rounded-lg" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Mini cart: slides in from the end edge when something is added or the cart icon is pressed.
 * Only this shell is in the start-up bundle; the content (pricing, promotions, totals) loads when
 * the page is idle or when the drawer first opens.
 */
export function CartDrawer() {
  const { t } = useI18n();
  const open = useUiStore((state) => state.cartOpen);
  const set = useUiStore((state) => state.set);
  const count = useCartCount();
  const isEmpty = useCartStore((state) => state.lines.length === 0);
  const close = () => set({ cartOpen: false });

  useEffect(() => {
    const prefetch = () => void loadContent().catch(() => undefined);
    const timer = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(prefetch);
      else prefetch();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <Dialog
      open={open}
      onClose={close}
      variant="drawer-end"
      title={t("cart.drawerTitle", { count })}
      bodyClassName="px-0 py-0"
      footer={
        !isEmpty && (
          <Suspense fallback={<Skeleton className="h-28 w-full rounded-lg" />}>
            <CartDrawerFooter onClose={close} />
          </Suspense>
        )
      }
    >
      <Suspense fallback={<BodySkeleton />}>
        <CartDrawerBody onClose={close} />
      </Suspense>
    </Dialog>
  );
}
