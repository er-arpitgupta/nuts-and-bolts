import { useId, useState, type FormEvent } from "react";
import { CreditCard, Lock, Plus, Star, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  PageHeader,
  toast,
} from "@nb/ui";
import { useCurrentCustomer } from "@/entities/customer";
import {
  cardLabel,
  expiryLabel,
  isExpired,
  useCustomerCards,
  usePaymentMethodStore,
  validateCard,
  type CardInput,
  type SavedCard,
} from "@/entities/payment-method";
import { CardBrandMark } from "@/features/payment/CardBrandMark";
import { CardFields } from "@/features/payment/CardFields";
import { CARD_FIELDS, EMPTY_CARD, cardFieldId, cardToSave } from "@/features/payment/card-form";

function AddCardDialog({
  open,
  onClose,
  customerId,
}: {
  open: boolean;
  onClose: () => void;
  customerId: string;
}) {
  const { t } = useI18n();
  const formId = useId();
  const [card, setCard] = useState<CardInput>(EMPTY_CARD);
  const [makeDefault, setMakeDefault] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof CardInput, string>>>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = validateCard(card);
    setErrors(Object.fromEntries(Object.entries(found).map(([key, value]) => [key, t(value!)])));
    const first = CARD_FIELDS.find((field) => found[field]);
    if (first) {
      document.getElementById(cardFieldId("account", first))?.focus();
      return;
    }
    const saved = cardToSave(card);
    if (!saved) return;
    usePaymentMethodStore.getState().save({ ...saved, customerId }, makeDefault);
    toast.success(t("payments.page.added"), { description: cardLabel(saved.brand, saved.last4) });
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("payments.page.addTitle")}
      description={t("payments.page.storageNote")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} icon={<Lock aria-hidden="true" />}>
            {t("common.save")}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <CardFields value={card} onChange={setCard} errors={errors} idPrefix="account" />
        <p className="text-xs text-fg-subtle">{t("payments.card.testHint")}</p>
        <Checkbox
          checked={makeDefault}
          onChange={(event) => setMakeDefault(event.target.checked)}
          label={t("payments.page.makeDefault")}
        />
      </form>
    </Dialog>
  );
}

export default function PaymentMethodsPage() {
  const { t } = useI18n();
  usePageMeta({ title: t("payments.page.title"), noIndex: true });
  const customer = useCurrentCustomer()!;
  const cards = useCustomerCards(customer.id);
  const [adding, setAdding] = useState<number | null>(null);
  const [removing, setRemoving] = useState<SavedCard | null>(null);
  const [now] = useState(() => new Date());

  const add = () => setAdding(Date.now());

  return (
    <>
      <PageHeader
        title={t("payments.page.title")}
        description={t("payments.page.description")}
        actions={
          cards.length > 0 && (
            <Button icon={<Plus aria-hidden="true" />} onClick={add}>
              {t("payments.page.add")}
            </Button>
          )
        }
      />
      {cards.length === 0 ? (
        <EmptyState
          icon={<CreditCard />}
          title={t("payments.page.emptyTitle")}
          description={t("payments.page.emptyBody")}
          action={
            <Button icon={<Plus aria-hidden="true" />} onClick={add}>
              {t("payments.page.add")}
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {cards.map((card) => {
            const expired = isExpired(card.expMonth, card.expYear, now);
            const label = cardLabel(card.brand, card.last4);
            return (
              <li key={card.id}>
                <Card className="flex h-full animate-fade-up flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CardBrandMark brand={card.brand} className="h-8 min-w-12" />
                      <div>
                        <p className="font-semibold text-fg">{label}</p>
                        <p className="text-sm text-fg-muted">{card.holder}</p>
                      </div>
                    </div>
                    {card.isDefault && <Badge tone="primary">{t("payments.saved.default")}</Badge>}
                  </div>
                  <p className="text-sm text-fg-muted">
                    {expired ? (
                      <Badge tone="danger">{t("payments.saved.expired")}</Badge>
                    ) : (
                      t("payments.saved.expires", {
                        date: expiryLabel(card.expMonth, card.expYear),
                      })
                    )}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-3">
                    {!card.isDefault && (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<Star aria-hidden="true" />}
                        onClick={() => {
                          usePaymentMethodStore.getState().setDefault(card.id);
                          toast.success(t("payments.page.defaultChanged"));
                        }}
                      >
                        {t("payments.page.setDefault")}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 aria-hidden="true" />}
                      className="text-danger hover:bg-danger-soft hover:text-danger"
                      onClick={() => setRemoving(card)}
                      aria-label={t("payments.page.removeNamed", { card: label })}
                    >
                      {t("payments.page.remove")}
                    </Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 flex items-start gap-2 text-sm text-fg-muted">
        <Lock className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
        {t("payments.page.storageNote")}
      </p>

      {adding !== null && (
        <AddCardDialog key={adding} open onClose={() => setAdding(null)} customerId={customer.id} />
      )}
      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) usePaymentMethodStore.getState().remove(removing.id);
          setRemoving(null);
          toast.success(t("payments.page.removed"));
        }}
        title={t("payments.page.removeTitle")}
        description={
          removing
            ? t("payments.page.removeBody", { card: cardLabel(removing.brand, removing.last4) })
            : undefined
        }
        confirmLabel={t("payments.page.remove")}
      />
    </>
  );
}
