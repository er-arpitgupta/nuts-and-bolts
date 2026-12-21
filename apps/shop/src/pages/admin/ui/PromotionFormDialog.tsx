import { useId, useState, type FormEvent } from "react";
import { Gift, PackagePlus, X } from "lucide-react";
import { useI18n, type MessageKey } from "@nb/platform/i18n";
import { Button, Checkbox, Chip, Dialog, Field, Input, Select, Switch, toast } from "@nb/ui";
import { CHANNEL_CATEGORIES, useCategoryLabel } from "@nb/commerce/product";
import { useCatalog } from "@/entities/product";
import {
  PROMOTION_KINDS,
  draftFromPromotion,
  emptyPromotionDraft,
  kindHasValue,
  usePromotionsStore,
  validatePromotionDraft,
  type Promotion,
  type PromotionDraft,
  type PromotionErrors,
  type PromotionProblem,
} from "@/entities/promotion";
import { ProductPickerDialog } from "@/features/product-picker/ProductPickerDialog";

const PROBLEM_MESSAGE: Record<PromotionProblem, MessageKey> = {
  required: "validation.required",
  tooLong: "validation.tooLong",
  codeFormat: "admin.promotions.error.codeFormat",
  codeTaken: "admin.promotions.error.codeTaken",
  percentRange: "admin.promotions.error.percentRange",
  positive: "validation.positive",
  notNegative: "admin.promotions.error.notNegative",
  integer: "admin.promotions.error.integer",
  endBeforeStart: "admin.promotions.error.endBeforeStart",
  flashRules: "admin.promotions.error.flashRules",
  giftProduct: "admin.promotions.error.giftProduct",
};

const FIELD_ORDER: Array<keyof PromotionDraft> = [
  "name",
  "code",
  "value",
  "giftProductId",
  "minSubtotal",
  "startsAt",
  "endsAt",
  "flash",
  "affiliate",
  "maxUses",
];

/** Create or edit a promotion: code, offer, scope, schedule, limits and status. */
export function PromotionFormDialog({
  open,
  promotion,
  onClose,
}: {
  open: boolean;
  /** The promotion to edit; null creates one. */
  promotion: Promotion | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const formId = useId();
  const categoryLabel = useCategoryLabel();
  const { byId } = useCatalog();
  const [draft, setDraft] = useState<PromotionDraft>(() =>
    promotion ? draftFromPromotion(promotion) : emptyPromotionDraft()
  );
  const [errors, setErrors] = useState<PromotionErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [picker, setPicker] = useState<"products" | "gift" | null>(null);
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    if (open) {
      setDraft(promotion ? draftFromPromotion(promotion) : emptyPromotionDraft());
      setErrors({});
      setSubmitted(false);
    }
  }

  const validate = (next: PromotionDraft) =>
    validatePromotionDraft(next, usePromotionsStore.getState().promotions, promotion?.id);
  const set = <K extends keyof PromotionDraft>(key: K, value: PromotionDraft[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    if (submitted) setErrors(validate(next).errors);
  };
  const fieldId = (key: keyof PromotionDraft) => `${formId}-${key}`;
  const error = (key: keyof PromotionDraft) =>
    errors[key] ? t(PROBLEM_MESSAGE[errors[key]!]) : undefined;
  const gift = draft.giftProductId !== null ? byId.get(draft.giftProductId) : undefined;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const result = validate(draft);
    setErrors(result.errors);
    if (!result.input) {
      const first = FIELD_ORDER.find((key) => result.errors[key]);
      if (first) document.getElementById(fieldId(first))?.focus();
      return;
    }
    const store = usePromotionsStore.getState();
    if (promotion) store.update(promotion.id, result.input);
    else store.create(result.input);
    toast.success(promotion ? t("admin.promotions.saved") : t("admin.promotions.created"));
    onClose();
  };

  const toggleCategory = (category: string) =>
    set(
      "categories",
      draft.categories.includes(category)
        ? draft.categories.filter((item) => item !== category)
        : [...draft.categories, category]
    );

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        size="xl"
        title={
          promotion ? t("admin.promotions.form.editTitle") : t("admin.promotions.form.createTitle")
        }
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form={formId}>
              {t("admin.promotions.form.save")}
            </Button>
          </>
        }
      >
        <form id={formId} noValidate onSubmit={onSubmit} className="grid gap-5 md:grid-cols-2">
          <Field
            id={fieldId("name")}
            label={t("admin.promotions.form.name")}
            hint={t("admin.promotions.form.nameHint")}
            error={error("name")}
            required
          >
            <Input
              value={draft.name}
              maxLength={100}
              onChange={(event) => set("name", event.target.value)}
            />
          </Field>
          <Field
            id={fieldId("code")}
            label={t("admin.promotions.form.code")}
            hint={t("admin.promotions.form.codeHint")}
            error={error("code")}
          >
            <Input
              value={draft.code}
              maxLength={24}
              autoComplete="off"
              spellCheck={false}
              className="font-mono uppercase"
              onChange={(event) => set("code", event.target.value)}
            />
          </Field>
          <Field id={fieldId("kind")} label={t("admin.promotions.form.kind")} required>
            <Select
              value={draft.kind}
              onValueChange={(kind) => set("kind", kind)}
              options={PROMOTION_KINDS.map((kind) => ({
                value: kind,
                label: t(`admin.promotions.kind.${kind}`),
              }))}
            />
          </Field>
          {kindHasValue(draft.kind) && (
            <Field
              id={fieldId("value")}
              label={t(
                draft.kind === "amount"
                  ? "admin.promotions.form.valueAmount"
                  : draft.kind === "bogo"
                    ? "admin.promotions.form.valueBogo"
                    : "admin.promotions.form.valuePercent"
              )}
              error={error("value")}
              required
            >
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={draft.value}
                onChange={(event) => set("value", event.target.value)}
              />
            </Field>
          )}
          {draft.kind === "gift" && (
            <Field
              id={fieldId("giftProductId")}
              label={t("admin.promotions.form.gift")}
              error={error("giftProductId")}
              required
            >
              <div className="flex flex-wrap items-center gap-2">
                {gift && <Chip>{gift.title}</Chip>}
                <Button
                  id={fieldId("giftProductId")}
                  variant="secondary"
                  size="sm"
                  icon={<Gift aria-hidden="true" />}
                  onClick={() => setPicker("gift")}
                >
                  {t("admin.promotions.form.chooseGift")}
                </Button>
              </div>
            </Field>
          )}

          <fieldset className="flex flex-col gap-3 md:col-span-2">
            <legend className="text-sm font-medium text-fg">
              {t("admin.promotions.form.scope")}
            </legend>
            <p className="-mt-1 text-xs text-fg-subtle">{t("admin.promotions.form.scopeHint")}</p>
            <div className="grid max-h-48 grid-cols-2 gap-x-4 gap-y-2 overflow-y-auto rounded-xl border border-border p-3 sm:grid-cols-3">
              {CHANNEL_CATEGORIES.shop.map((category) => (
                <Checkbox
                  key={category}
                  label={categoryLabel(category)}
                  checked={draft.categories.includes(category)}
                  onChange={() => toggleCategory(category)}
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-fg-muted">
                {t("admin.promotions.form.productsCount", { count: draft.productIds.length })}
              </span>
              <Button
                variant="secondary"
                size="sm"
                icon={<PackagePlus aria-hidden="true" />}
                onClick={() => setPicker("products")}
              >
                {t("admin.promotions.form.chooseProducts")}
              </Button>
              {draft.productIds.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<X aria-hidden="true" />}
                  onClick={() => set("productIds", [])}
                >
                  {t("common.clear")}
                </Button>
              )}
            </div>
          </fieldset>

          <Field
            id={fieldId("minSubtotal")}
            label={t("admin.promotions.form.minSubtotal")}
            error={error("minSubtotal")}
          >
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={draft.minSubtotal}
              onChange={(event) => set("minSubtotal", event.target.value)}
            />
          </Field>
          <Field
            id={fieldId("maxUses")}
            label={t("admin.promotions.form.maxUses")}
            hint={t("admin.promotions.form.maxUsesHint")}
            error={error("maxUses")}
          >
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={draft.maxUses}
              onChange={(event) => set("maxUses", event.target.value)}
            />
          </Field>
          <Field
            id={fieldId("startsAt")}
            label={t("admin.promotions.form.startsAt")}
            error={error("startsAt")}
          >
            <Input
              type="datetime-local"
              value={draft.startsAt}
              onChange={(event) => set("startsAt", event.target.value)}
            />
          </Field>
          <Field
            id={fieldId("endsAt")}
            label={t("admin.promotions.form.endsAt")}
            error={error("endsAt")}
          >
            <Input
              type="datetime-local"
              value={draft.endsAt}
              onChange={(event) => set("endsAt", event.target.value)}
            />
          </Field>
          <Field
            id={fieldId("affiliate")}
            label={t("admin.promotions.form.affiliate")}
            hint={t("admin.promotions.form.affiliateHint")}
            error={error("affiliate")}
          >
            <Input
              value={draft.affiliate}
              maxLength={90}
              onChange={(event) => set("affiliate", event.target.value)}
            />
          </Field>
          <div className="flex flex-col gap-3 md:pt-7">
            <Checkbox
              id={fieldId("flash")}
              checked={draft.flash}
              onChange={(event) => set("flash", event.target.checked)}
              label={t("admin.promotions.form.flash")}
              description={t("admin.promotions.form.flashHint")}
              aria-invalid={errors.flash ? true : undefined}
              aria-describedby={errors.flash ? `${fieldId("flash")}-error` : undefined}
            />
            {errors.flash && (
              <p
                id={`${fieldId("flash")}-error`}
                role="alert"
                className="text-xs font-medium text-danger"
              >
                {error("flash")}
              </p>
            )}
            <Checkbox
              checked={draft.firstOrderOnly}
              onChange={(event) => set("firstOrderOnly", event.target.checked)}
              label={t("admin.promotions.form.firstOrderOnly")}
            />
          </div>
          <Switch
            checked={draft.active}
            onCheckedChange={(active) => set("active", active)}
            label={t("admin.promotions.form.active")}
            description={t("admin.promotions.form.activeHint")}
            className="md:col-span-2"
          />
        </form>
      </Dialog>

      <ProductPickerDialog
        open={picker !== null}
        onClose={() => setPicker(null)}
        multiple={picker === "products"}
        initialIds={
          picker === "gift"
            ? draft.giftProductId !== null
              ? [draft.giftProductId]
              : []
            : draft.productIds
        }
        title={
          picker === "gift"
            ? t("admin.promotions.form.giftPickerTitle")
            : t("admin.promotions.form.pickerTitle")
        }
        confirmLabel={t("common.apply")}
        onConfirm={(products) => {
          if (picker === "gift") set("giftProductId", products[0]?.id ?? null);
          else
            set(
              "productIds",
              products.map((product) => product.id)
            );
          setPicker(null);
        }}
      />
    </>
  );
}
