import { useState } from "react";
import { MapPinned, Plus } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Button, ConfirmDialog, EmptyState, PageHeader, toast } from "@nb/ui";
import {
  addAddress,
  removeAddress,
  setDefaultAddress,
  updateAddress,
  useCurrentUser,
  type Address,
} from "@/entities/user";
import { AddressCard, AddressFormDialog, type AddressFormResult } from "@nb/commerce/account/ui";

export default function AddressesPage() {
  const { t } = useI18n();
  usePageMeta({ title: t("account.addresses.title"), noIndex: true });
  const user = useCurrentUser();
  const [form, setForm] = useState<{ open: boolean; address: Address | null; key: number }>({
    open: false,
    address: null,
    key: 0,
  });
  const [deleting, setDeleting] = useState<{ open: boolean; address: Address | null }>({
    open: false,
    address: null,
  });
  if (!user) return null;

  const labelOf = (address: Address | null) => address?.label || t("account.addresses.untitled");
  const openForm = (address: Address | null) =>
    setForm((current) => ({ open: true, address, key: current.key + 1 }));
  const closeForm = () => setForm((current) => ({ ...current, open: false }));

  const onSave = ({ input, makeDefaultShipping, makeDefaultBilling }: AddressFormResult) => {
    const id = form.address ? form.address.id : addAddress(user.id, input).id;
    if (form.address) updateAddress(user.id, form.address.id, input);
    if (makeDefaultShipping) setDefaultAddress(user.id, "shipping", id);
    if (makeDefaultBilling) setDefaultAddress(user.id, "billing", id);
    toast.success(form.address ? t("account.addresses.updated") : t("account.addresses.added"));
    closeForm();
  };

  const onDelete = () => {
    if (!deleting.address) return;
    removeAddress(user.id, deleting.address.id);
    toast.success(t("account.addresses.deleted", { label: labelOf(deleting.address) }));
    setDeleting((current) => ({ ...current, open: false }));
  };

  const rank = (address: Address) =>
    (address.id === user.defaultShippingId ? 0 : 2) +
    (address.id === user.defaultBillingId ? 0 : 1);
  const addresses = [...user.addresses].sort((a, b) => rank(a) - rank(b));

  return (
    <>
      <PageHeader
        title={t("account.addresses.title")}
        description={t("account.addresses.description")}
        actions={
          addresses.length > 0 && (
            <Button onClick={() => openForm(null)} icon={<Plus aria-hidden="true" />}>
              {t("account.addresses.add")}
            </Button>
          )
        }
      />

      {addresses.length === 0 ? (
        <EmptyState
          icon={<MapPinned />}
          title={t("account.addresses.emptyTitle")}
          description={t("account.addresses.emptyBody")}
          action={
            <Button onClick={() => openForm(null)} icon={<Plus aria-hidden="true" />}>
              {t("account.addresses.add")}
            </Button>
          }
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-fg-muted" aria-live="polite">
            {t("account.addresses.count", { count: addresses.length })}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {addresses.map((address) => (
              <li key={address.id} className="flex">
                <AddressCard
                  address={address}
                  defaultShipping={address.id === user.defaultShippingId}
                  defaultBilling={address.id === user.defaultBillingId}
                  onEdit={() => openForm(address)}
                  onDelete={() => setDeleting({ open: true, address })}
                  onSetDefault={(kind) => {
                    setDefaultAddress(user.id, kind, address.id);
                    toast.success(
                      kind === "shipping"
                        ? t("account.addresses.defaultShippingSet", { label: labelOf(address) })
                        : t("account.addresses.defaultBillingSet", { label: labelOf(address) })
                    );
                  }}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <AddressFormDialog
        key={form.key}
        open={form.open}
        onClose={closeForm}
        address={form.address}
        isDefaultShipping={Boolean(form.address && form.address.id === user.defaultShippingId)}
        isDefaultBilling={Boolean(form.address && form.address.id === user.defaultBillingId)}
        onSave={onSave}
      />
      <ConfirmDialog
        open={deleting.open}
        onClose={() => setDeleting((current) => ({ ...current, open: false }))}
        onConfirm={onDelete}
        title={t("account.addresses.deleteTitle")}
        description={t("account.addresses.deleteBody", { label: labelOf(deleting.address) })}
        confirmLabel={t("common.delete")}
      />
    </>
  );
}
