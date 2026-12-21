import type { MessageKey } from "@nb/platform/i18n";

/**
 * Editorial looks of the lookbook. The text is in `blog.look.<id>.title|description`; the large
 * photo is one of the `imageProductId` product's images.
 */
export interface Look {
  id: string;
  /** Product whose photo shows the look. */
  imageProductId: number;
  /** Which of that product's images (0 = first). */
  imageIndex: number;
  /** The outfit, in the order it is described. */
  productIds: readonly number[];
}

export const LOOKS: readonly Look[] = [
  {
    id: "city-weekend",
    imageProductId: 181,
    imageIndex: 0,
    productIds: [181, 176, 186, 154, 182],
  },
  {
    id: "smart-casual",
    imageProductId: 83,
    imageIndex: 0,
    productIds: [83, 92, 93, 156],
  },
  {
    id: "summer-escape",
    imageProductId: 163,
    imageIndex: 0,
    productIds: [163, 175, 187, 158, 184],
  },
  {
    id: "evening-glam",
    imageProductId: 177,
    imageIndex: 0,
    productIds: [177, 173, 7, 4, 189],
  },
];

export const lookKey = (id: string, part: "title" | "description" | "eyebrow") =>
  `blog.look.${id}.${part}` as MessageKey;

export const findLook = (id: string | undefined) => LOOKS.find((look) => look.id === id) ?? null;
