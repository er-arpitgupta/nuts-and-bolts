import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { BookmarkCheck, BookmarkPlus, ListPlus } from "lucide-react";
import { cn } from "@nb/platform/lib/cn";
import { useI18n } from "@nb/platform/i18n";
import { Button, Dialog, Field, Input, QuantityStepper, Radio, toast } from "@nb/ui";
import { addItemToList, LIST_NAME_MAX, useListStore, useVisibleLists } from "@/entities/list";
import { MAX_LINE_QTY, normalizeQuantity, type Product } from "@/entities/product";
import { useCurrentUser } from "@/entities/user";

const NEW = "__new__";

/** Adds a product (with quantity) to an existing requisition list or to a new one. */
function AddToListDialog({
  product,
  open,
  onClose,
  initialQuantity,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
  initialQuantity?: number;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const lists = useVisibleLists(user?.id, user?.companyId).filter(
    (list) => list.userId === user?.id
  );
  const [choice, setChoice] = useState<string>(lists[0]?.id ?? NEW);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState(initialQuantity ?? product.moq);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;
  const selected = lists.some((list) => list.id === choice) ? choice : lists.length ? choice : NEW;

  const submit = () => {
    let listId = selected;
    let listName = lists.find((list) => list.id === selected)?.name ?? "";
    if (selected === NEW) {
      if (!name.trim()) {
        setError(t("validation.required"));
        return;
      }
      const created = useListStore.getState().createList({
        userId: user.id,
        companyId: user.companyId,
        ownerName: user.name,
        name,
        description: "",
        shared: false,
      });
      listId = created.id;
      listName = created.name;
    }
    addItemToList(listId, product.id, quantity);
    toast.success(t("lists.added", { list: listName }), { description: product.title });
    setName("");
    setError(null);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("lists.addToList")}
      description={product.title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit}>{t("common.add")}</Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium text-fg">{t("lists.chooseList")}</legend>
          {lists.map((list) => (
            <Radio
              key={list.id}
              name="list"
              value={list.id}
              checked={selected === list.id}
              onChange={() => setChoice(list.id)}
              label={list.name}
              description={t("common.items", { count: list.items.length })}
            />
          ))}
          <Radio
            name="list"
            value={NEW}
            checked={selected === NEW}
            onChange={() => setChoice(NEW)}
            label={t("lists.newList")}
          />
        </fieldset>
        {selected === NEW && (
          <Field label={t("lists.newListName")} error={error} required>
            <Input
              value={name}
              maxLength={LIST_NAME_MAX}
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />
          </Field>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-fg">{t("common.quantity")}</span>
          <QuantityStepper
            value={quantity}
            onChange={setQuantity}
            min={product.moq}
            step={product.packSize}
            max={MAX_LINE_QTY}
            normalize={(raw) => normalizeQuantity(product, raw)}
            label={t("common.quantityFor", { name: product.title })}
          />
        </div>
      </form>
    </Dialog>
  );
}

export function AddToListButton({
  product,
  quantity,
  className,
  compact = false,
}: {
  product: Product;
  quantity?: number;
  className?: string;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        size={compact ? "icon" : "md"}
        className={cn(className)}
        aria-label={compact ? t("product.saveToListNamed", { name: product.title }) : undefined}
        aria-haspopup="dialog"
        title={t("lists.addToList")}
        onClick={() =>
          user
            ? setOpen(true)
            : void navigate(`/login?redirect=${encodeURIComponent(pathname + search)}`)
        }
        icon={<ListPlus aria-hidden="true" />}
      >
        {!compact && t("product.saveToList")}
      </Button>
      {user && open && (
        <AddToListDialog
          product={product}
          open={open}
          onClose={() => setOpen(false)}
          initialQuantity={quantity}
        />
      )}
    </>
  );
}

/**
 * Round "Save to list" button over product images (favourites live in requisition lists). It opens
 * the add-to-list dialog; guests are sent to sign in first. Filled when the product is already in
 * one of the user's lists.
 */
export function SaveToListButton({
  product,
  className,
  size = "md",
}: {
  product: Product;
  className?: string;
  size?: "sm" | "md";
}) {
  const { t } = useI18n();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const userId = user?.id ?? null;
  const saved = useListStore((state) =>
    userId
      ? state.lists.some(
          (list) =>
            list.userId === userId && list.items.some((item) => item.productId === product.id)
        )
      : false
  );
  const label = saved
    ? t("product.savedInLists", { name: product.title })
    : t("product.saveToListNamed", { name: product.title });
  const Icon = saved ? BookmarkCheck : BookmarkPlus;

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        title={label}
        onClick={() =>
          user
            ? setOpen(true)
            : void navigate(`/login?redirect=${encodeURIComponent(pathname + search)}`)
        }
        className={cn(
          "grid cursor-pointer place-items-center rounded-full bg-surface/90 text-fg-muted shadow-card backdrop-blur transition-[color,transform] hover:text-primary active:scale-95",
          size === "sm" ? "size-8" : "size-9",
          saved && "text-primary",
          className
        )}
      >
        <Icon
          key={String(saved)}
          className={cn("size-4", saved && "animate-pop")}
          aria-hidden="true"
        />
      </button>
      {user && open && (
        <AddToListDialog product={product} open={open} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
