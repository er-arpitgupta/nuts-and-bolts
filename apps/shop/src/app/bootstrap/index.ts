import { initI18n } from "@nb/platform/i18n";
import { initTheme } from "@nb/platform/theme/theme";
import { registerImageCache } from "@nb/platform/lib/image-cache";
import { ignoreSkippedViewTransitions } from "@nb/platform/lib/view-transitions";
import { safeStorage, STORAGE_PREFIX } from "@nb/platform/lib/persisted-store";
import { coreLocales } from "@nb/ui/locales";
import { commerceLocales } from "@nb/commerce/locales";
import { startSessionWatch, useCustomersStore } from "@/entities/customer";
import { rollFlashSales, usePromotionsStore } from "@/entities/promotion";
import { shopLocales } from "@/locales";
import { configureShopCommerce } from "../commerce";

/** Bump to re-seed demo data for everyone (existing stored data is replaced). */
const DATA_VERSION = 1;
const VERSION_KEY = `${STORAGE_PREFIX}data-version`;

/**
 * Runs before the first render: seeds the local "database", applies the theme and loads the saved
 * language (no flash of untranslated text or of the wrong theme). Seeding and the dictionary
 * download run in parallel.
 */
export async function bootstrap(): Promise<void> {
  configureShopCommerce();
  initTheme();
  registerImageCache();
  ignoreSkippedViewTransitions();
  await Promise.all([prepareData(), initI18n([coreLocales, commerceLocales, shopLocales])]);
  // Demo flash sales roll forward, so the deals page always has live countdowns.
  const promotions = usePromotionsStore.getState();
  promotions.replaceAll(rollFlashSales(promotions.promotions, Date.now()));
  startSessionWatch();
}

async function prepareData(): Promise<void> {
  const version = Number(safeStorage.getItem(VERSION_KEY)) || 0;
  if (version < DATA_VERSION || useCustomersStore.getState().customers.length === 0) {
    // Only first visits and data upgrades need the demo data, so it is not in the start-up bundle.
    const { seedDemoData } = await import("./seed");
    await seedDemoData();
    safeStorage.setItem(VERSION_KEY, String(DATA_VERSION));
  }
}
