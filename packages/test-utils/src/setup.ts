import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { useI18nStore, type Dictionary } from "@nb/platform/i18n";
import { resetPersistedStores } from "@nb/platform/lib/persisted-store";

/**
 * Shared test environment for every package and app (jest-dom matchers, jsdom shims, clean
 * storage per test). Each project's own setup file imports this and loads its English strings.
 */

/** Apps load dictionaries lazily during bootstrap; tests render with these English strings. */
export function loadTestMessages(...dictionaries: Dictionary[]) {
  useI18nStore.setState({
    language: "en",
    messages: Object.assign({}, ...dictionaries),
    loading: false,
  });
}

// jsdom does not implement these browser APIs.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

Element.prototype.scrollIntoView ??= () => undefined;
window.scrollTo = () => undefined;

// jsdom hides [popover] elements but cannot show them (no top layer): floating panels are
// mounted only while open, so treat every popover as shown.
const popoverStyle = document.createElement("style");
popoverStyle.textContent = "[popover] { display: block; }";
document.head.append(popoverStyle);

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetPersistedStores();
});

afterEach(() => {
  cleanup();
});
