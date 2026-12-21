import { useId, useState } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "@nb/platform/i18n";
import { Button, Checkbox, Dialog, Field, Input, toast } from "@nb/ui";
import { LIST_NAME_MAX, useListStore } from "@/entities/list";
import { useCurrentUser } from "@/entities/user";

type Items = ReadonlyArray<{ productId: number; quantity: number }>;

/** Saves several products with quantities as a new requisition list (cart page, quick order). */
export function SaveAsListDialog({
  open,
  onClose,
  items,
  defaultName,
}: {
  open: boolean;
  onClose: () => void;
  items: Items;
  defaultName: string;
}) {
  const { t } = useI18n();
  const formId = useId();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("cart.saveList.title")}
      description={t("cart.saveList.description")}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId}>
            {t("common.save")}
          </Button>
        </>
      }
    >
      {/* The dialog mounts its content on every opening, so the form starts fresh. */}
      <SaveAsListForm id={formId} items={items} defaultName={defaultName} onDone={onClose} />
    </Dialog>
  );
}

function SaveAsListForm({
  id,
  items,
  defaultName,
  onDone,
}: {
  id: string;
  items: Items;
  defaultName: string;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const [name, setName] = useState(defaultName);
  const [shared, setShared] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!user) return;
    if (!name.trim()) {
      setError(t("validation.required"));
      return;
    }
    const list = useListStore.getState().createList(
      {
        userId: user.id,
        companyId: user.companyId,
        ownerName: user.name,
        name,
        description: "",
        shared,
      },
      items.map((item) => ({ productId: item.productId, quantity: item.quantity, note: "" }))
    );
    toast.success(t("cart.saveList.saved", { name: list.name }), {
      action: {
        label: t("cart.saveList.view"),
        onClick: () => void navigate(`/account/lists/${list.id}`),
      },
    });
    onDone();
  };

  return (
    <form
      id={id}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Field label={t("cart.saveList.name")} error={error} required>
        <Input
          value={name}
          maxLength={LIST_NAME_MAX}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          autoFocus
        />
      </Field>
      <Checkbox
        checked={shared}
        onChange={(event) => setShared(event.target.checked)}
        label={t("cart.saveList.share")}
        description={t("cart.saveList.shareHint")}
      />
      <p className="text-sm text-fg-muted">{t("cart.saveList.items", { count: items.length })}</p>
    </form>
  );
}
