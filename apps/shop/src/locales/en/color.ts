import type { Message } from "@nb/platform/i18n";

/** Colour names of product options (owner: foundation). */
export default {
  "color.black": "Black",
  "color.white": "White",
  "color.grey": "Grey",
  "color.navy": "Navy",
  "color.blue": "Blue",
  "color.red": "Red",
  "color.pink": "Pink",
  "color.green": "Green",
  "color.beige": "Beige",
  "color.brown": "Brown",
  "color.gold": "Gold",
  "color.silver": "Silver",
} satisfies Record<`color.${string}`, Message>;
