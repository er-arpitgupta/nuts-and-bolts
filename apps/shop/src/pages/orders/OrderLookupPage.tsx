import { useId, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { PackageSearch, Search } from "lucide-react";
import { Trans, useI18n, type MessageKey } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { simulateLatency } from "@nb/platform/lib/async";
import { isValidEmail } from "@nb/commerce/account";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  PageContainer,
  PageHeader,
} from "@nb/ui";
import { useCurrentCustomer, useGuestStore } from "@/entities/customer";
import { lookupOrder, useOrder } from "@/entities/order";
import { FulfilmentSummary } from "@/widgets/order-details/FulfilmentSummary";
import { OrderLinesList } from "@/widgets/order-details/OrderLinesList";
import { OrderStatusBadge, OrderTotalsList } from "@/widgets/order-details/OrderParts";
import { OrderProgress, TrackingCard } from "@/widgets/order-details/OrderProgress";
import { OrderTimeline } from "@/widgets/order-details/OrderTimeline";

const NUMBER_PATTERN = /^[A-Z]{3}-[A-Z0-9]+-\d{4}$/i;

function FoundOrder({ number, onReset }: { number: string; onReset: () => void }) {
  const { t, formatDate } = useI18n();
  const order = useOrder(number);
  if (!order) return null;
  return (
    <section
      aria-labelledby="found-order"
      className="flex animate-fade-up flex-col gap-5"
      tabIndex={-1}
      id="lookup-result"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="found-order"
            className="flex flex-wrap items-center gap-3 text-xl font-semibold text-fg"
          >
            {t("orders.detail.title", { number: order.number })}
            <OrderStatusBadge status={order.status} />
          </h2>
          <p className="text-sm text-fg-muted">
            {t("orders.detail.placed", { date: formatDate(order.createdAt, "long") })}
          </p>
        </div>
        <Button variant="secondary" onClick={onReset}>
          {t("orders.lookup.another")}
        </Button>
      </div>
      <OrderProgress order={order} />
      <TrackingCard order={order} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card>
          <CardHeader title={t("orders.detail.items")} />
          <CardBody className="pt-2">
            <OrderLinesList lines={order.lines} />
          </CardBody>
        </Card>
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader title={t("orders.detail.summary")} />
            <CardBody>
              <OrderTotalsList order={order} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={t("orders.detail.delivery")} />
            <CardBody>
              <FulfilmentSummary order={order} />
            </CardBody>
          </Card>
        </div>
      </div>
      <Card>
        <CardHeader title={t("orders.detail.history")} />
        <CardBody>
          <OrderTimeline order={order} />
        </CardBody>
      </Card>
    </section>
  );
}

export default function OrderLookupPage() {
  const { t } = useI18n();
  usePageMeta({
    title: t("orders.lookup.title"),
    description: t("orders.lookup.metaDescription"),
    noIndex: true,
  });
  const customer = useCurrentCustomer();
  const guestEmail = useGuestStore((state) => state.email);
  const prefix = useId();
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState(customer?.email ?? guestEmail);
  const [errors, setErrors] = useState<{ number?: MessageKey; email?: MessageKey }>({});
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!number.trim()) next.number = "validation.required";
    else if (!NUMBER_PATTERN.test(number.trim())) next.number = "orders.lookup.invalidNumber";
    if (!email.trim()) next.email = "validation.required";
    else if (!isValidEmail(email)) next.email = "validation.email";
    setErrors(next);
    setNotFound(false);
    if (next.number || next.email) {
      document.getElementById(`${prefix}-${next.number ? "number" : "email"}`)?.focus();
      return;
    }
    setBusy(true);
    await simulateLatency(500);
    const order = lookupOrder(number, email);
    setBusy(false);
    if (!order) {
      setNotFound(true);
      return;
    }
    setFound(order.number);
    window.setTimeout(() => document.getElementById("lookup-result")?.focus(), 50);
  };

  return (
    <PageContainer className="max-w-5xl">
      <PageHeader title={t("orders.lookup.title")} description={t("orders.lookup.description")} />
      {found ? (
        <FoundOrder number={found} onReset={() => setFound(null)} />
      ) : (
        <Card className="max-w-xl">
          <CardBody>
            <form
              noValidate
              onSubmit={(event) => void submit(event)}
              className="flex flex-col gap-4"
            >
              {notFound && (
                <Alert tone="danger" title={t("orders.lookup.notFound")}>
                  {customer ? null : (
                    <Trans
                      k="orders.lookup.signIn"
                      tags={{
                        login: (children) => (
                          <Link
                            to="/login?redirect=%2Faccount%2Forders"
                            className="font-medium text-primary hover:underline"
                          >
                            {children}
                          </Link>
                        ),
                      }}
                    />
                  )}
                </Alert>
              )}
              <Field
                id={`${prefix}-number`}
                label={t("orders.lookup.number")}
                hint={t("orders.lookup.numberHint")}
                error={errors.number && t(errors.number)}
                required
              >
                <Input
                  value={number}
                  onChange={(event) => setNumber(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  className="font-mono uppercase"
                  maxLength={24}
                />
              </Field>
              <Field
                id={`${prefix}-email`}
                label={t("common.email")}
                error={errors.email && t(errors.email)}
                required
              >
                <Input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <Button
                type="submit"
                size="lg"
                loading={busy}
                icon={<Search aria-hidden="true" />}
                className="self-start"
              >
                {busy ? t("orders.lookup.searching") : t("orders.lookup.submit")}
              </Button>
            </form>
          </CardBody>
        </Card>
      )}
      {!found && !customer && (
        <p className="mt-6 flex items-center gap-2 text-sm text-fg-muted">
          <PackageSearch className="size-4" aria-hidden="true" />
          <Trans
            k="orders.lookup.signIn"
            tags={{
              login: (children) => (
                <Link
                  to="/login?redirect=%2Faccount%2Forders"
                  className="font-medium text-primary hover:underline"
                >
                  {children}
                </Link>
              ),
            }}
          />
        </p>
      )}
    </PageContainer>
  );
}
