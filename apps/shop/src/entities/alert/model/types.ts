/** What a shopper is waiting for (labels: `alerts.type.<type>`). */
export type AlertType = "back_in_stock" | "price_drop";

/**
 * A back-in-stock or price-drop alert, kept on the device. Signed-in customers get an in-app
 * notification when it triggers; guests leave an e-mail address instead.
 */
export interface ProductAlert {
  id: string;
  type: AlertType;
  productId: number;
  /** The colour/size the shopper is waiting for (null = the product as a whole). */
  variantId: string | null;
  /** Signed-in customer who asked, or null for a guest. */
  customerId: string | null;
  /** Where the shopper is told (lower case); null only for customers without one. */
  email: string | null;
  /** Price drop: alert when today's price falls below this (USD). Null = any drop. */
  targetPrice: number | null;
  /** Today's price when the alert was created (USD), shown as "down from". */
  priceAtCreation: number;
  createdAt: string;
  /** When the condition was met (null = still waiting). */
  triggeredAt: string | null;
}

/** Who an alert belongs to: a customer, or a guest identified by e-mail. */
export interface AlertOwner {
  customerId: string | null;
  email: string | null;
}

export type AlertInput = Omit<ProductAlert, "id" | "createdAt" | "triggeredAt">;
