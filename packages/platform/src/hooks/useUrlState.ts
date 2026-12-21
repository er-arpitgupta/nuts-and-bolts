import { useCallback, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router";

/**
 * Typed URL query state for lists (search, sort, filters, page, page size).
 *
 * - The URL is the source of truth: state survives refresh, back/forward and can be shared.
 * - Changing anything except `page` resets `page` to 1.
 * - With `persistKey`, the last query is kept in sessionStorage and restored when the user comes
 *   back to the list through a plain link (e.g. the header menu), so pagination is "stateful".
 * - Default values are omitted from the URL to keep links short.
 */

export interface Param<T> {
  defaultValue: T;
  parse(raw: string | null): T;
  serialize(value: T): string | null;
}

export const param = {
  string(defaultValue = ""): Param<string> {
    return {
      defaultValue,
      parse: (raw) => raw ?? defaultValue,
      serialize: (value) => (value && value !== defaultValue ? value : null),
    };
  },
  number(defaultValue: number, { min = -Infinity, max = Infinity } = {}): Param<number> {
    return {
      defaultValue,
      parse(raw) {
        const value = Number(raw);
        if (raw === null || raw === "" || !Number.isFinite(value)) return defaultValue;
        return Math.min(Math.max(value, min), max);
      },
      serialize: (value) => (value === defaultValue ? null : String(value)),
    };
  },
  enum<const V extends string>(values: readonly V[], defaultValue: V): Param<V> {
    return {
      defaultValue,
      parse: (raw) => (values.includes(raw as V) ? (raw as V) : defaultValue),
      serialize: (value) => (value === defaultValue ? null : value),
    };
  },
  list(): Param<string[]> {
    return {
      defaultValue: [],
      parse: (raw) =>
        raw
          ? raw
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
          : [],
      serialize: (value) => (value.length ? value.join(",") : null),
    };
  },
  boolean(): Param<boolean> {
    return {
      defaultValue: false,
      parse: (raw) => raw === "1" || raw === "true",
      serialize: (value) => (value ? "1" : null),
    };
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Schema = Record<string, Param<any>>;
export type UrlState<S extends Schema> = {
  [K in keyof S]: S[K] extends Param<infer T> ? T : never;
};

const storageKey = (key: string) => `nb:list:${key}`;

function readSaved(key: string | undefined): string | null {
  if (!key) return null;
  try {
    return window.sessionStorage.getItem(storageKey(key)) || null;
  } catch {
    return null;
  }
}

function save(key: string | undefined, params: URLSearchParams, keys: string[]) {
  if (!key) return;
  const own = new URLSearchParams();
  for (const name of keys) {
    const value = params.get(name);
    if (value !== null) own.set(name, value);
  }
  try {
    if (own.size) window.sessionStorage.setItem(storageKey(key), own.toString());
    else window.sessionStorage.removeItem(storageKey(key));
  } catch {
    /* ignore */
  }
}

export function useUrlState<S extends Schema>(schema: S, options: { persistKey?: string } = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { persistKey } = options;
  const keys = Object.keys(schema);
  const keyList = keys.join(",");

  const hasOwnParams = keys.some((key) => searchParams.has(key));
  const saved = hasOwnParams ? null : readSaved(persistKey);
  const effective = useMemo(
    () => (saved ? new URLSearchParams(saved) : searchParams),
    [saved, searchParams]
  );
  const serialized = keys.map((key) => `${key}=${effective.get(key) ?? ""}`).join("&");

  const state = useMemo(() => {
    const result: Record<string, unknown> = {};
    for (const key of keys) result[key] = schema[key]!.parse(effective.get(key));
    return result as UrlState<S>;
    // `serialized` captures every value the state depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serialized]);

  // Restore the saved query into the URL so refresh and sharing see the same state.
  useEffect(() => {
    if (saved) {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          new URLSearchParams(saved).forEach((value, key) => next.set(key, value));
          return next;
        },
        { replace: true, preventScrollReset: true }
      );
    }
  }, [saved, setSearchParams]);

  // Landing on a shared link: remember its query for the next visit.
  useEffect(() => {
    if (hasOwnParams) save(persistKey, searchParams, keyList.split(","));
  }, [hasOwnParams, persistKey, searchParams, keyList]);

  const setState = useCallback(
    (patch: Partial<UrlState<S>>, { replace = false }: { replace?: boolean } = {}) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(patch)) {
            const definition = schema[key];
            if (!definition) continue;
            const raw = definition.serialize(value);
            if (raw === null) next.delete(key);
            else next.set(key, raw);
          }
          if ("page" in schema && !("page" in patch)) next.delete("page");
          save(persistKey, next, keyList.split(","));
          return next;
        },
        { replace, preventScrollReset: true }
      );
    },
    [schema, setSearchParams, persistKey, keyList]
  );

  const reset = useCallback(
    (keep: Array<keyof S & string> = []) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const key of keyList.split(",")) if (!keep.includes(key)) next.delete(key);
          save(persistKey, next, keyList.split(","));
          return next;
        },
        { preventScrollReset: true }
      );
    },
    [persistKey, setSearchParams, keyList]
  );

  return [state, setState, reset] as const;
}
