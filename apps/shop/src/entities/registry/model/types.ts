/** Occasions a gift registry can be for (labels: `registry.event.<type>`). */
export const REGISTRY_EVENTS = ["wedding", "baby", "birthday", "housewarming"] as const;
export type RegistryEvent = (typeof REGISTRY_EVENTS)[number];

/** Public registries can be found by search; private ones only with the link. */
export const REGISTRY_PRIVACY = ["public", "private"] as const;
type RegistryPrivacy = (typeof REGISTRY_PRIVACY)[number];

export interface RegistryItem {
  /** `productId|variantId`: one line per product choice. */
  key: string;
  productId: number;
  variantId: string | null;
  /** Units the hosts would like. */
  wanted: number;
  /** Units guests have bought (or are buying). */
  purchased: number;
  addedAt: string;
}

/** A gift registry: hosts, the occasion and the gifts they would like. */
export interface Registry {
  /** Also the share link: /registry/<id>. */
  id: string;
  ownerId: string;
  /** Names shown on the registry, e.g. "Emma & James". */
  hosts: string;
  title: string;
  eventType: RegistryEvent;
  /** YYYY-MM-DD */
  eventDate: string;
  /** Note to guests. */
  message: string;
  city: string;
  privacy: RegistryPrivacy;
  createdAt: string;
  updatedAt: string;
  items: RegistryItem[];
}

export type RegistryInput = Pick<
  Registry,
  "hosts" | "title" | "eventType" | "eventDate" | "message" | "city" | "privacy"
>;
