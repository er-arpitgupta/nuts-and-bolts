import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  CornerDownLeft,
  Globe,
  FolderOpen,
  HelpCircle,
  Home,
  Keyboard,
  LayoutGrid,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { useHotkeys, isMac } from "@nb/platform/hooks/useHotkeys";
import { useUiStore } from "@nb/platform/model/ui-store";
import { setThemePreference } from "@nb/platform/theme/theme";
import { Dialog, Kbd, RemoteImg } from "@nb/ui";
import {
  categoryPath,
  productPath,
  searchProducts,
  sellableCategories,
  useCatalog,
  useCategoryLabel,
} from "@/entities/product";
import { useCurrentUser } from "@/entities/user";
import { useSignOut } from "@/features/auth/useSignOut";
import { useSearchHistory } from "@nb/commerce/search";
import { useAccountNavigation } from "@/widgets/account-nav/useAccountNavigation";

interface Command {
  id: string;
  group: "products" | "pages" | "actions";
  label: string;
  hint?: string;
  icon?: LucideIcon;
  image?: string;
  run: () => void;
}

/**
 * ⌘K / Ctrl+K palette: jump to products, categories and pages, or run actions (theme, sign out).
 * Also registers the global keyboard shortcuts.
 */
export function CommandPalette() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const open = useUiStore((state) => state.paletteOpen);
  const shortcutsOpen = useUiStore((state) => state.shortcutsOpen);
  const set = useUiStore((state) => state.set);
  const user = useCurrentUser();

  useHotkeys({
    "mod+k": () => set({ paletteOpen: !useUiStore.getState().paletteOpen }),
    "/": () => {
      const input = document.getElementById("site-search");
      if (input && input.offsetParent !== null) input.focus();
      else set({ paletteOpen: true });
    },
    "?": () => set({ shortcutsOpen: true }),
    "g h": () => void navigate("/"),
    "g p": () => void navigate("/products"),
    "g c": () => void navigate("/cart"),
    "g o": () => void navigate("/account/orders"),
    "g q": () => void navigate("/quick-order"),
    "g d": () => void navigate("/account"),
  });

  return (
    <>
      <Dialog
        open={open}
        onClose={() => set({ paletteOpen: false })}
        title={t("palette.title")}
        hideTitle
        size="lg"
        className="mt-[12dvh] mb-auto max-h-[70dvh]"
        bodyClassName="p-0"
      >
        {open && (
          <PaletteBody onClose={() => set({ paletteOpen: false })} signedIn={Boolean(user)} />
        )}
      </Dialog>
      <Dialog
        open={shortcutsOpen}
        onClose={() => set({ shortcutsOpen: false })}
        title={t("shortcuts.title")}
        size="sm"
      >
        <ShortcutList />
      </Dialog>
    </>
  );
}

function PaletteBody({ onClose, signedIn }: { onClose: () => void; signedIn: boolean }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const catalog = useCatalog();
  const categoryLabel = useCategoryLabel();
  const sections = useAccountNavigation();
  const history = useSearchHistory();
  const signOut = useSignOut();
  const set = useUiStore((state) => state.set);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const commands = useMemo<Command[]>(() => {
    const go = (to: string) => () => {
      onClose();
      void navigate(to, { viewTransition: true });
    };
    const term = query.trim().toLowerCase();
    const matches = (text: string) => !term || text.toLowerCase().includes(term);

    const pageList: Command[] = [
      { id: "home", group: "pages", label: t("nav.home"), icon: Home, run: go("/") },
      {
        id: "products",
        group: "pages",
        label: t("nav.shopAll"),
        icon: LayoutGrid,
        run: go("/products"),
      },
      {
        id: "quick",
        group: "pages",
        label: t("nav.quickOrder"),
        icon: Zap,
        run: go("/quick-order"),
      },
      { id: "cart", group: "pages", label: t("nav.cart"), icon: ShoppingCart, run: go("/cart") },
      ...sections.flatMap((section) =>
        section.items.map((item) => ({
          id: item.to,
          group: "pages" as const,
          label: item.label,
          hint: section.label,
          icon: item.icon,
          run: go(item.to),
        }))
      ),
      { id: "help", group: "pages", label: t("nav.help"), icon: HelpCircle, run: go("/help") },
      { id: "contact", group: "pages", label: t("nav.contact"), icon: Mail, run: go("/contact") },
      ...sellableCategories().map((slug) => ({
        id: `cat-${slug}`,
        group: "pages" as const,
        label: categoryLabel(slug),
        hint: t("nav.categories"),
        icon: FolderOpen,
        run: go(categoryPath(slug)),
      })),
    ];
    const pages = pageList.filter(
      (command) => matches(command.label) && (term || !command.id.startsWith("cat-"))
    );

    const products: Command[] = term
      ? searchProducts(catalog.products, term)
          .slice(0, 6)
          .map((product) => ({
            id: `p-${product.id}`,
            group: "products",
            label: product.title,
            hint: product.sku,
            image: product.thumbnail,
            run: go(productPath(product)),
          }))
      : [];
    if (term)
      products.push({
        id: "search",
        group: "products",
        label: t("palette.searchFor", { query: query.trim() }),
        icon: Search,
        run: () => {
          history.add(query.trim());
          go(`/search?q=${encodeURIComponent(query.trim())}`)();
        },
      });

    const actionList: Command[] = [
      {
        id: "light",
        group: "actions",
        label: t("palette.action.themeLight"),
        icon: Sun,
        run: () => {
          onClose();
          setThemePreference("light");
        },
      },
      {
        id: "dark",
        group: "actions",
        label: t("palette.action.themeDark"),
        icon: Moon,
        run: () => {
          onClose();
          setThemePreference("dark");
        },
      },
      {
        id: "system",
        group: "actions",
        label: t("palette.action.themeSystem"),
        icon: Monitor,
        run: () => {
          onClose();
          setThemePreference("system");
        },
      },
      ...(signedIn
        ? [
            {
              id: "prefs",
              group: "actions" as const,
              label: t("palette.action.language"),
              icon: Globe,
              run: go("/account/preferences"),
            },
          ]
        : []),
      {
        id: "shortcuts",
        group: "actions",
        label: t("palette.action.shortcuts"),
        icon: Keyboard,
        run: () => {
          onClose();
          set({ shortcutsOpen: true });
        },
      },
      ...(signedIn
        ? [
            {
              id: "signout",
              group: "actions" as const,
              label: t("palette.action.signOut"),
              icon: LogOut,
              run: () => {
                onClose();
                signOut();
              },
            },
          ]
        : []),
    ];
    const actions = actionList.filter((command) => matches(command.label));

    return [...products, ...pages.slice(0, term ? 8 : 10), ...actions];
  }, [
    query,
    catalog.products,
    sections,
    categoryLabel,
    t,
    navigate,
    onClose,
    signedIn,
    history,
    signOut,
    set,
  ]);

  const index = Math.min(active, Math.max(commands.length - 1, 0));
  const groups = (["products", "pages", "actions"] as const)
    .map((group) => ({ group, items: commands.filter((command) => command.group === group) }))
    .filter((entry) => entry.items.length);

  return (
    <div className="flex max-h-[inherit] flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search className="size-5 shrink-0 text-fg-subtle" aria-hidden="true" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={commands[index] ? `palette-${commands[index].id}` : undefined}
          aria-label={t("palette.placeholder")}
          placeholder={t("palette.placeholder")}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((value) => (value + 1) % Math.max(commands.length, 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((value) => (value - 1 + commands.length) % Math.max(commands.length, 1));
            } else if (event.key === "Enter") {
              event.preventDefault();
              commands[index]?.run();
            }
          }}
          className="h-14 w-full bg-transparent text-base text-fg placeholder:text-fg-subtle focus:outline-none"
        />
        <Kbd>Esc</Kbd>
      </div>
      <div
        id="palette-list"
        role="listbox"
        aria-label={t("palette.title")}
        className="min-h-0 flex-1 overflow-y-auto p-2"
      >
        {commands.length === 0 && (
          <p className="px-3 py-10 text-center text-sm text-fg-muted">{t("palette.empty")}</p>
        )}
        {groups.map(({ group, items }) => (
          <div key={group} role="group" aria-label={t(`palette.${group}`)} className="mb-2">
            <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-fg-subtle uppercase">
              {t(`palette.${group}`)}
            </p>
            {items.map((command) => {
              const position = commands.indexOf(command);
              const selected = position === index;
              const Icon = command.icon;
              return (
                <div
                  key={command.id}
                  id={`palette-${command.id}`}
                  role="option"
                  aria-selected={selected}
                  tabIndex={-1}
                  onMouseMove={() => setActive(position)}
                  onClick={() => command.run()}
                  onKeyDown={(event) => event.key === "Enter" && command.run()}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm",
                    selected ? "bg-primary-soft text-primary-soft-fg" : "text-fg"
                  )}
                >
                  {command.image ? (
                    <RemoteImg
                      src={command.image}
                      alt=""
                      className="size-8 rounded-md bg-surface-2 object-contain"
                    />
                  ) : (
                    Icon && (
                      <span className="grid size-8 place-items-center rounded-md bg-surface-2 text-fg-muted">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                    )
                  )}
                  <span className="min-w-0 flex-1 truncate">{command.label}</span>
                  {command.hint && (
                    <span className="truncate text-xs text-fg-subtle">{command.hint}</span>
                  )}
                  {selected && (
                    <CornerDownLeft className="size-4 flip-rtl opacity-60" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="hidden items-center gap-4 border-t border-border px-4 py-2.5 text-xs text-fg-subtle sm:flex">
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> {t("palette.navigate")}
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>↵</Kbd> {t("palette.select")}
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>Esc</Kbd> {t("palette.close")}
        </span>
      </div>
    </div>
  );
}

function ShortcutList() {
  const { t } = useI18n();
  const mod = isMac() ? "⌘" : "Ctrl";
  const rows: Array<[string[], string]> = [
    [[mod, "K"], t("shortcuts.palette")],
    [["/"], t("shortcuts.search")],
    [["?"], t("shortcuts.help")],
    [["G", "H"], t("shortcuts.goHome")],
    [["G", "C"], t("shortcuts.goCart")],
    [["G", "O"], t("shortcuts.goOrders")],
    [["G", "Q"], t("shortcuts.goQuickOrder")],
    [["G", "D"], t("shortcuts.goDashboard")],
  ];
  return (
    <dl className="flex flex-col divide-y divide-border">
      {rows.map(([keys, label]) => (
        <div key={label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
          <dt className="text-fg-muted">{label}</dt>
          <dd className="flex items-center gap-1">
            {keys.map((key, index) => (
              <span key={key} className="flex items-center gap-1">
                {index > 0 && keys[0] === "G" && (
                  <span className="text-xs text-fg-subtle">{t("shortcuts.then")}</span>
                )}
                <Kbd>{key}</Kbd>
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
