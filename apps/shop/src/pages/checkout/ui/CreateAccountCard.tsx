import { useId, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { UserPlus } from "lucide-react";
import { Trans, useI18n, type MessageKey } from "@nb/platform/i18n";
import { validatePassword } from "@nb/commerce/account";
import { PasswordInput, PasswordStrength } from "@nb/commerce/account/ui";
import { Button, Card, Field, toast } from "@nb/ui";
import { findCustomerByEmail, useCustomersStore } from "@/entities/customer";
import { register } from "@/entities/customer/api/auth";
import { WELCOME_BONUS } from "@/entities/loyalty";
import type { Order } from "@/entities/order";
import { claimGuestOrders } from "@/features/checkout-place-order/claim-orders";
import { welcomeCustomer } from "@/features/checkout-place-order/welcome";

/** "Save your details for next time": turns a guest order into an account (e-mail prefilled). */
export function CreateAccountCard({ order }: { order: Order }) {
  const { t } = useI18n();
  const id = useId();
  const customers = useCustomersStore((state) => state.customers);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);
  const exists = Boolean(findCustomerByEmail(customers, order.email));
  const name =
    order.shippingAddress?.name || order.billingAddress?.name || order.email.split("@")[0]!;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = validatePassword(password)[0];
    if (problem) {
      setError(problem);
      document.getElementById(id)?.focus();
      return;
    }
    setBusy(true);
    const result = await register({ name, email: order.email, password, phone: order.phone });
    if (!result.ok) {
      setBusy(false);
      setError(Object.values(result.errors)[0] ?? "auth.error.generic");
      return;
    }
    welcomeCustomer(result.customer, "checkout");
    claimGuestOrders(result.customer);
    toast.success(t("checkout.confirmation.account.done"));
  };

  return (
    <Card className="mt-5 animate-fade-up p-5 [animation-delay:320ms] sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
        <UserPlus className="size-5 text-primary" aria-hidden="true" />
        {t("checkout.confirmation.account.title")}
      </h2>
      {exists ? (
        <p className="mt-2 text-sm text-fg-muted">
          <Trans
            k="checkout.confirmation.account.exists"
            values={{ email: order.email }}
            tags={{
              login: (children) => (
                <Link
                  to="/login?redirect=%2Faccount%2Forders"
                  className="font-semibold text-primary hover:underline"
                >
                  {children}
                </Link>
              ),
            }}
          />
        </p>
      ) : (
        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          className="mt-2 flex flex-col gap-4"
        >
          <p className="text-sm text-fg-muted">
            {t("checkout.confirmation.account.body", { points: WELCOME_BONUS })}
          </p>
          <input type="email" autoComplete="username" value={order.email} readOnly hidden />
          <Field
            id={id}
            label={t("checkout.confirmation.account.password")}
            error={error ? t(error) : undefined}
            required
          >
            <PasswordInput
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError(null);
              }}
            />
          </Field>
          <PasswordStrength password={password} />
          <Button type="submit" loading={busy} className="self-start">
            {t("checkout.confirmation.account.submit")}
          </Button>
        </form>
      )}
    </Card>
  );
}
