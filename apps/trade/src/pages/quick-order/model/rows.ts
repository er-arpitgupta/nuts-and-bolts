import type { EntryRow } from "./parse";

let counter = 0;

/** A new empty row for the "Enter SKUs" form (ids are unique for the session). */
export const blankRow = (): EntryRow => {
  counter += 1;
  return { id: `row-${counter}`, text: "", productId: null, quantity: "" };
};

export const blankRows = (count: number): EntryRow[] => Array.from({ length: count }, blankRow);

export const INITIAL_ROWS = 4;
export const MAX_ROWS = 200;
