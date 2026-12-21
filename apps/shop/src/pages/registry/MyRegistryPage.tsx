import { useState } from "react";
import { Link } from "react-router";
import { CalendarDays, Eye, Gift, Lock, Pencil, Plus, Share2, Trash2, Users } from "lucide-react";
import { SITE_URL } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Field,
  PageHeader,
  Progress,
  Select,
  buttonVariants,
  toast,
} from "@nb/ui";
import { track } from "@/entities/analytics";
import { useCurrentCustomer } from "@/entities/customer";
import { useCatalog, type RetailProduct } from "@/entities/product";
import {
  registryPath,
  registryProgress,
  useOwnedRegistries,
  useRegistryStore,
  type Registry,
} from "@/entities/registry";
import { ProductPickerDialog } from "@/features/product-picker/ProductPickerDialog";
import { absoluteUrl, shareLink } from "@/features/share/share";
import { EVENT_ICONS, eventDay } from "./model/events";
import { Countdown } from "./ui/RegistryCard";
import { RegistryFormDialog } from "./ui/RegistryFormDialog";
import { RegistryItemRow } from "./ui/RegistryItemRow";

const schema = { registry: param.string() };

/** The variant a new gift starts with: the first one in stock (hosts can change it). */
const defaultVariant = (product: RetailProduct) =>
  product.variants.find((variant) => variant.stock > 0)?.id ?? product.variants[0]?.id ?? null;

function RegistryManager({
  registry,
  onEdit,
  onDelete,
}: {
  registry: Registry;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t, formatDate } = useI18n();
  const { byId } = useCatalog();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [now] = useState(() => new Date());
  const Icon = EVENT_ICONS[registry.eventType];
  const progress = registryProgress(registry);
  const store = useRegistryStore.getState;

  const share = async () => {
    const url = absoluteUrl(registryPath(registry.id), SITE_URL || window.location.origin);
    const result = await shareLink({
      url,
      title: registry.title,
      text: t("registry.detail.shareText", { title: registry.title }),
    });
    if (result === "copied") toast.success(t("registry.detail.linkCopied"));
    if (result === "shared" || result === "copied")
      track("share", { method: result, content_type: "registry", item_id: registry.id });
  };

  const addGifts = (products: RetailProduct[]) => {
    for (const product of products)
      store().addItem(registry.id, product.id, defaultVariant(product), 1);
    setPickerOpen(false);
    toast.success(t("registry.mine.added", { count: products.length }));
  };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title={
            <span className="inline-flex flex-wrap items-center gap-2">
              <Icon className="size-5 text-primary" aria-hidden="true" />
              {registry.title}
            </span>
          }
          description={t("registry.detail.hostedBy", { hosts: registry.hosts })}
          actions={
            registry.privacy === "private" ? (
              <Badge>
                <Lock aria-hidden="true" />
                {t("registry.privacy.private")}
              </Badge>
            ) : (
              <Badge tone="success">
                <Users aria-hidden="true" />
                {t("registry.privacy.public")}
              </Badge>
            )
          }
        />
        <CardBody className="flex flex-col gap-4">
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-fg-muted">
            <li>{t(`registry.event.${registry.eventType}`)}</li>
            <li className="flex items-center gap-2">
              <CalendarDays className="size-4 text-fg-subtle" aria-hidden="true" />
              <time dateTime={registry.eventDate}>
                {formatDate(eventDay(registry.eventDate), "long")}
              </time>
            </li>
            {registry.city && <li>{registry.city}</li>}
            <li>
              <Countdown eventDate={registry.eventDate} now={now} />
            </li>
          </ul>
          <div className="flex flex-col gap-1.5">
            <p className="flex justify-between text-sm text-fg-muted">
              <span>{t("registry.gifts", { count: registry.items.length })}</span>
              <span className="tabular-nums">
                {t("registry.progress", { purchased: progress.purchased, wanted: progress.wanted })}
              </span>
            </p>
            <Progress
              value={progress.purchased}
              max={Math.max(progress.wanted, 1)}
              tone="success"
              label={t("registry.progressLabel", { title: registry.title })}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<Pencil aria-hidden="true" />}
              onClick={onEdit}
            >
              {t("registry.mine.edit")}
            </Button>
            <Link
              to={registryPath(registry.id)}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              <Eye aria-hidden="true" />
              {t("registry.mine.viewAsGuest")}
            </Link>
            <Button
              variant="secondary"
              size="sm"
              icon={<Share2 aria-hidden="true" />}
              onClick={() => void share()}
            >
              {t("registry.detail.share")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 aria-hidden="true" />}
              onClick={onDelete}
              className="text-danger hover:text-danger"
            >
              {t("registry.mine.delete")}
            </Button>
          </div>
        </CardBody>
      </Card>

      <section aria-labelledby="registry-gifts-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="registry-gifts-title" className="text-lg font-semibold text-fg">
              {t("registry.mine.giftsTitle")}
            </h2>
            <p className="text-sm text-fg-muted">{t("registry.mine.giftsDescription")}</p>
          </div>
          <Button icon={<Plus aria-hidden="true" />} onClick={() => setPickerOpen(true)}>
            {t("registry.mine.addGifts")}
          </Button>
        </div>
        {registry.items.length ? (
          <ul className="flex flex-col gap-3">
            {registry.items.map((item) => {
              const product = byId.get(item.productId);
              return (
                <RegistryItemRow
                  key={item.key}
                  item={item}
                  product={product}
                  onWanted={(wanted) => store().setWanted(registry.id, item.key, wanted)}
                  onVariant={(variantId) => store().setVariant(registry.id, item.key, variantId)}
                  onRemove={() => {
                    store().removeItem(registry.id, item.key);
                    toast.info(
                      t("registry.mine.removed", { name: product?.title ?? String(item.productId) })
                    );
                  }}
                />
              );
            })}
          </ul>
        ) : (
          <EmptyState
            compact
            icon={<Gift />}
            title={t("registry.mine.noGifts.title")}
            description={t("registry.mine.noGifts.body")}
            action={
              <Button icon={<Plus aria-hidden="true" />} onClick={() => setPickerOpen(true)}>
                {t("registry.mine.addGifts")}
              </Button>
            }
          />
        )}
      </section>

      <ProductPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onConfirm={addGifts}
        title={t("registry.mine.pickerTitle", { title: registry.title })}
        confirmLabel={t("registry.mine.addGifts")}
        excludeIds={registry.items.map((item) => item.productId)}
      />
    </div>
  );
}

/** The customer's registries: create, edit, add gifts, share and delete. */
export default function MyRegistryPage() {
  const { t } = useI18n();
  const customer = useCurrentCustomer();
  const registries = useOwnedRegistries(customer?.id);
  const [{ registry: selectedId }, setQuery] = useUrlState(schema);
  const [form, setForm] = useState<{ open: boolean; editing: Registry | null }>({
    open: false,
    editing: null,
  });
  const [deleting, setDeleting] = useState<Registry | null>(null);
  usePageMeta({ title: t("registry.mine.title"), noIndex: true });
  if (!customer) return null;

  const selected =
    registries.find((registry) => registry.id === selectedId) ?? registries[0] ?? null;
  const create = () => setForm({ open: true, editing: null });

  return (
    <>
      <PageHeader
        title={t("registry.mine.title")}
        description={t("registry.mine.description")}
        actions={
          registries.length > 0 && (
            <Button icon={<Plus aria-hidden="true" />} onClick={create}>
              {t("registry.mine.create")}
            </Button>
          )
        }
      />

      {registries.length > 1 && (
        <Field label={t("registry.mine.select")} className="mb-6 max-w-sm">
          <Select
            value={selected?.id ?? ""}
            onValueChange={(id) => setQuery({ registry: id })}
            options={registries.map((registry) => ({ value: registry.id, label: registry.title }))}
          />
        </Field>
      )}

      {selected ? (
        <RegistryManager
          key={selected.id}
          registry={selected}
          onEdit={() => setForm({ open: true, editing: selected })}
          onDelete={() => setDeleting(selected)}
        />
      ) : (
        <EmptyState
          icon={<Gift />}
          title={t("registry.mine.empty.title")}
          description={t("registry.mine.empty.body")}
          action={
            <Button icon={<Plus aria-hidden="true" />} onClick={create}>
              {t("registry.mine.create")}
            </Button>
          }
        />
      )}

      <RegistryFormDialog
        open={form.open}
        registry={form.editing}
        ownerId={customer.id}
        defaultHosts={customer.name}
        onClose={() => setForm((current) => ({ ...current, open: false }))}
        onSaved={(registry) => {
          setForm((current) => ({ ...current, open: false }));
          setQuery({ registry: registry.id }, { replace: true });
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t("registry.mine.deleteTitle", { title: deleting?.title ?? "" })}
        description={t("registry.mine.deleteBody")}
        confirmLabel={t("registry.mine.delete")}
        onConfirm={() => {
          if (deleting) useRegistryStore.getState().remove(deleting.id);
          setDeleting(null);
          setQuery({ registry: "" }, { replace: true });
          toast.success(t("registry.mine.deleted"));
        }}
      />
    </>
  );
}
