import { Check, Globe, Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { LANGUAGES, useI18n } from "@nb/platform/i18n";
import { CURRENCIES, type CurrencyCode } from "@nb/platform/lib/money";
import { usePreferences, type ThemePreference } from "@nb/platform/preferences/store";
import { setThemePreference, useTheme } from "@nb/platform/theme/theme";
import { Button, Field, MenuItem, MenuLabel, Popover, SegmentedControl, Select } from "@nb/ui";

const THEME_ICONS: Record<ThemePreference, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

/** Light / dark / system as a segmented control (account preferences, mobile menu). */
export function ThemeSwitcher({
  size = "md",
  iconOnly = size === "sm",
  className,
}: {
  size?: "sm" | "md";
  /** Icons only; the names stay available to assistive technology and as tooltips. */
  iconOnly?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const { preference } = useTheme();
  const options = (["light", "dark", "system"] as const).map((value) => {
    const Icon = THEME_ICONS[value];
    const label = t(`prefs.theme${value[0]!.toUpperCase()}${value.slice(1)}` as "prefs.themeLight");
    return {
      value,
      label: iconOnly ? null : label,
      title: label,
      icon: <Icon aria-hidden="true" />,
    };
  });
  return (
    <SegmentedControl
      label={t("prefs.theme")}
      options={options}
      value={preference}
      onValueChange={(value, point) => setThemePreference(value, point)}
      size={size}
      className={className}
    />
  );
}

/** Header theme menu: the icon shows the resolved theme. */
export function ThemeMenu() {
  const { t } = useI18n();
  const { preference, resolved } = useTheme();
  const Icon = resolved === "dark" ? Moon : Sun;
  const currentLabel = t(
    `prefs.theme${preference[0]!.toUpperCase()}${preference.slice(1)}` as "prefs.themeLight"
  );
  return (
    <Popover
      role="menu"
      label={t("prefs.theme")}
      trigger={(props) => (
        <Button
          {...props}
          variant="ghost"
          size="icon"
          aria-label={t("prefs.toggleTheme", { theme: currentLabel })}
        >
          <Icon key={resolved} className="animate-scale-in" aria-hidden="true" />
        </Button>
      )}
    >
      {(close) =>
        (["light", "dark", "system"] as const).map((value) => {
          const ItemIcon = THEME_ICONS[value];
          return (
            <MenuItem
              key={value}
              checked={preference === value}
              icon={<ItemIcon aria-hidden="true" />}
              onSelect={() => {
                close();
                setThemePreference(value);
              }}
            >
              {t(`prefs.theme${value[0]!.toUpperCase()}${value.slice(1)}` as "prefs.themeLight")}
            </MenuItem>
          );
        })
      }
    </Popover>
  );
}

/** Header language menu (16 languages, native names). */
export function LanguageMenu({ compact = false }: { compact?: boolean }) {
  const { t, language, setLanguage, loading } = useI18n();
  return (
    <Popover
      role="menu"
      label={t("prefs.chooseLanguage")}
      panelClassName="max-h-[min(70dvh,30rem)] w-60 overflow-y-auto"
      trigger={(props) => (
        <Button
          {...props}
          variant="ghost"
          size={compact ? "icon" : "sm"}
          aria-label={compact ? t("prefs.chooseLanguage") : undefined}
          loading={loading}
        >
          {!loading && <Globe aria-hidden="true" />}
          {!compact && (
            <>
              <span className="sr-only">{t("prefs.chooseLanguage")}</span>
              <span className="uppercase">{language}</span>
            </>
          )}
        </Button>
      )}
    >
      {(close) => (
        <>
          <MenuLabel>{t("prefs.language")}</MenuLabel>
          {LANGUAGES.map((item) => (
            <MenuItem
              key={item.code}
              checked={item.code === language}
              onSelect={() => {
                close();
                void setLanguage(item.code);
              }}
            >
              <span
                lang={item.code}
                dir={item.dir}
                className="flex items-center justify-between gap-3"
              >
                <span>{item.name}</span>
                {item.code === language && (
                  <Check className="size-4 text-primary" aria-hidden="true" />
                )}
              </span>
            </MenuItem>
          ))}
        </>
      )}
    </Popover>
  );
}

export function CurrencyMenu() {
  const { t } = useI18n();
  const currency = usePreferences((state) => state.currency);
  const setCurrency = usePreferences((state) => state.setCurrency);
  return (
    <Popover
      role="menu"
      label={t("prefs.chooseCurrency")}
      panelClassName="max-h-[min(70dvh,30rem)] w-56 overflow-y-auto"
      trigger={(props) => (
        <Button {...props} variant="ghost" size="sm">
          <span className="sr-only">{t("prefs.chooseCurrency")}:</span>
          <span className="font-mono text-xs">{currency}</span>
        </Button>
      )}
    >
      {(close) => (
        <>
          <MenuLabel>{t("prefs.currency")}</MenuLabel>
          {CURRENCIES.map((item) => (
            <MenuItem
              key={item.code}
              checked={item.code === currency}
              onSelect={() => {
                close();
                setCurrency(item.code);
              }}
            >
              <CurrencyLabel code={item.code} />
            </MenuItem>
          ))}
        </>
      )}
    </Popover>
  );
}

function CurrencyLabel({ code }: { code: CurrencyCode }) {
  const { locale } = useI18n();
  let name: string = code;
  try {
    name = new Intl.DisplayNames([locale], { type: "currency" }).of(code) ?? code;
  } catch {
    /* keep the code */
  }
  return (
    <span className="flex items-center gap-2">
      <span className="w-10 font-mono text-xs text-fg-subtle">{code}</span>
      <span className="truncate">{name}</span>
    </span>
  );
}

/** Full preference form: theme, language, currency (account page, mobile menu). */
export function PreferencesForm({
  className,
  compactTheme = false,
}: {
  className?: string;
  /** Theme switcher without the Light / Dark / System labels (narrow mobile menu). */
  compactTheme?: boolean;
}) {
  const { t, language, setLanguage, locale } = useI18n();
  const currency = usePreferences((state) => state.currency);
  const setCurrency = usePreferences((state) => state.setCurrency);
  const currencyName = (code: string) => {
    try {
      return new Intl.DisplayNames([locale], { type: "currency" }).of(code) ?? code;
    } catch {
      return code;
    }
  };
  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-fg">{t("prefs.theme")}</span>
        <ThemeSwitcher iconOnly={compactTheme} className={cn(compactTheme && "self-start")} />
        <p className="text-xs text-fg-subtle">{t("prefs.themeHint")}</p>
      </div>
      <Field label={t("prefs.language")} hint={t("prefs.languageHint")}>
        <Select
          value={language}
          onValueChange={(code) => void setLanguage(code)}
          options={LANGUAGES.map((item) => ({
            value: item.code,
            label:
              item.name === item.englishName ? item.name : `${item.name} — ${item.englishName}`,
            lang: item.code,
          }))}
        />
      </Field>
      <Field label={t("prefs.currency")} hint={t("prefs.currencyHint")}>
        <Select
          value={currency}
          onValueChange={setCurrency}
          options={CURRENCIES.map((item) => ({
            value: item.code,
            label: `${item.code} — ${currencyName(item.code)}`,
          }))}
        />
      </Field>
    </div>
  );
}
