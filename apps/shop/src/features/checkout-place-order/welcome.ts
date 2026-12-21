import { notify } from "@/entities/notification";
import { track } from "@/entities/analytics";
import { loyaltyActions } from "@/entities/loyalty";
import type { Customer } from "@/entities/customer";

/** First steps of a new account: welcome notification, welcome points and the sign-up event. */
export function welcomeCustomer(
  customer: Pick<Customer, "id">,
  method: "password" | "google" | "otp" | "checkout"
): void {
  notify([customer.id], "welcome", {}, "/account");
  loyaltyActions.welcome(customer.id);
  track("sign_up", { method });
}
