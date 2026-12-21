import { useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { createId } from "@nb/platform/lib/id";
import { type Address } from "@nb/commerce/account";
import { AddressCard, AddressFormDialog, type AddressFormResult } from "@nb/commerce/account/ui";
import { Button, ConfirmDialog, EmptyState, PageHeader, toast } from "@nb/ui";
import { useCurrentCustomer, useCustomersStore } from "@/entities/customer";

type Editing = { address: Address | null; key: number } | null;

export default function AddressesPage() {
  const { t } = useI18n();
  usePageMeta({ title: t("account.addresses.title"), noIndex: true });
  const customer = useCurrentCustomer()!;
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Address | null>(null);
  const update = useCustomersStore((state) => state.update);
  const { addresses, defaultAddressId } = customer;

  const save = ({ input, makeDefaultShipping, makeDefaultBilling }: AddressFormResult) => {
    const existing = editing?.address ?? null;
    const id = existing?.id ?? createId("adr");
    update(customer.id, (current) => ({
      ...current,
      addresses: existing
        ? current.addresses.map((address) => (address.id === id ? { ...input, id } : address))
        : [...current.addresses, { ...input, id }],
      defaultAddressId:
        makeDefaultShipping || makeDefaultBilling || !current.defaultAddressId
          ? id
          : current.defaultAddressId,
    }));
    setEditing(null);
    toast.success(t("account.addresses.saved"));
  };

  const remove = () => {
    if (!deleting) return;
    update(customer.id, (current) => {
      const rest = current.addresses.filter((address) => address.id !== deleting.id);
      return {
        ...current,
        addresses: rest,
        defaultAddressId:
          current.defaultAddressId === deleting.id
            ? (rest[0]?.id ?? null)
            : current.defaultAddressId,
      };
    });
    setDeleting(null);
    toast.success(t("account.addresses.deleted"));
  };

  const setDefault = (id: string) => {
    update(customer.id, (current) => ({ ...current, defaultAddressId: id }));
    toast.success(t("account.addresses.defaultSet"));
  };

  const open = (address: Address | null) => setEditing({ address, key: Date.now() });

  return (
    <>
      <PageHeader
        title={t("account.addresses.title")}
        description={t("account.addresses.description")}
        actions={
          addresses.length > 0 && (
            <Button icon={<Plus aria-hidden="true" />} onClick={() => open(null)}>
              {t("account.addresses.add")}
            </Button>
          )
        }
      />
      {addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin />}
          title={t("account.addresses.emptyTitle")}
          description={t("account.addresses.emptyBody")}
          action={
            <Button icon={<Plus aria-hidden="true" />} onClick={() => open(null)}>
              {t("account.addresses.add")}
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((address) => (
            <li key={address.id} className="flex">
              <AddressCard
                address={address}
                defaultShipping={address.id === defaultAddressId}
                defaultBilling={address.id === defaultAddressId}
                onEdit={() => open(address)}
                onDelete={() => setDeleting(address)}
                onSetDefault={() => setDefault(address.id)}
              />
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <AddressFormDialog
          key={editing.key}
          open
          onClose={() => setEditing(null)}
          address={editing.address}
          isDefaultShipping={editing.address?.id === defaultAddressId}
          isDefaultBilling={editing.address?.id === defaultAddressId}
          onSave={save}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        title={t("account.addresses.deleteTitle")}
        description={t("account.addresses.deleteBody", {
          label: deleting?.label || t("account.addresses.untitled"),
        })}
        confirmLabel={t("common.delete")}
      />
    </>
  );
}
