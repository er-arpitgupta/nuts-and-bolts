import { initI18n } from "@nb/platform/i18n";
import { coreLocales } from "@nb/ui/locales";
import { commerceLocales } from "@nb/commerce/locales";
import { tradeLocales } from "@/locales";
import { initTheme } from "@nb/platform/theme/theme";
import { registerImageCache } from "@nb/platform/lib/image-cache";
import { ignoreSkippedViewTransitions } from "@nb/platform/lib/view-transitions";
import { safeStorage, STORAGE_PREFIX } from "@nb/platform/lib/persisted-store";
import { startSessionWatch, useAccountsStore } from "@/entities/user";
import { hasLegacyData, migrateFavorites, migrateLegacyData, takeLegacyFavorites } from "./legacy";
import { configureTradeCommerce } from "../commerce";

/**
 * Bump to re-seed demo data for everyone (existing stored data is replaced).
 * 4: trade-only catalogue references, trade-account applications, "Favourites" list.
 */
const DATA_VERSION = 4;
const VERSION_KEY = `${STORAGE_PREFIX}data-version`;

/**
 * Runs before the first render: seeds or migrates the local "database", applies the theme and
 * loads the saved language (so there is no flash of untranslated text or of the wrong theme).
 * The dictionary download and the data seeding run in parallel.
 */
export async function bootstrap(): Promise<void> {
  configureTradeCommerce();
  initTheme();
  registerImageCache();
  ignoreSkippedViewTransitions();
  await Promise.all([prepareData(), initI18n([coreLocales, commerceLocales, tradeLocales])]);
  startSessionWatch();
}

async function prepareData(): Promise<void> {
  // Read before a re-seed replaces the stored lists; applied once the accounts are in place.
  const favorites = takeLegacyFavorites();
  const version = Number(safeStorage.getItem(VERSION_KEY)) || 0;
  if (version < DATA_VERSION || useAccountsStore.getState().users.length === 0) {
    // Only first visits and data upgrades need the demo data, so it is not in the start-up bundle.
    const { seedDemoData } = await import("./seed");
    await seedDemoData();
    if (hasLegacyData()) await migrateLegacyData();
    safeStorage.setItem(VERSION_KEY, String(DATA_VERSION));
  }
  migrateFavorites(favorites);
}
