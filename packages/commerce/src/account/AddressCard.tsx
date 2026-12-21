import { MapPin, MoreVertical, Pencil, Receipt, Trash2, Truck } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Badge, Button, Card, CardBody, CardFooter, MenuItem, MenuLabel, Popover } from "@nb/ui";
import type { Address } from "./address";
import { AddressBlock } from "./AddressBlock";
import { countryName } from "./countries";

export function AddressCard({
  address,
  defaultShipping,
  defaultBilling,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  address: Address;
  defaultShipping: boolean;
  defaultBilling: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: (kind: "shipping" | "billing") => void;
}) {
  const { t, locale } = useI18n();
  const label = address.label || t("account.addresses.untitled");
  return (
    <Card className="flex w-full animate-fade-up flex-col transition-shadow hover:shadow-raised">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
            <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </h2>
          {(defaultShipping || defaultBilling) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {defaultShipping && (
                <Badge tone="primary">
                  <Truck aria-hidden="true" />
                  {t("account.addresses.defaultShipping")}
                </Badge>
              )}
              {defaultBilling && (
                <Badge tone="info">
                  <Receipt aria-hidden="true" />
                  {t("account.addresses.defaultBilling")}
                </Badge>
              )}
            </div>
          )}
        </div>
        <Popover
          role="menu"
          label={t("account.addresses.actionsFor", { label })}
          trigger={(props) => (
            <Button
              {...props}
              variant="ghost"
              size="icon-sm"
              aria-label={t("account.addresses.actionsFor", { label })}
            >
              <MoreVertical aria-hidden="true" />
            </Button>
          )}
        >
          {(close) => (
            <>
              <MenuLabel>{t("account.addresses.makeDefault")}</MenuLabel>
              <MenuItem
                icon={<Truck aria-hidden="true" />}
                disabled={defaultShipping}
                onSelect={() => {
                  close();
                  onSetDefault("shipping");
                }}
              >
                {t("account.addresses.setDefaultShipping")}
              </MenuItem>
              <MenuItem
                icon={<Receipt aria-hidden="true" />}
                disabled={defaultBilling}
                onSelect={() => {
                  close();
                  onSetDefault("billing");
                }}
              >
                {t("account.addresses.setDefaultBilling")}
              </MenuItem>
            </>
          )}
        </Popover>
      </div>
      <CardBody className="flex-1">
        <AddressBlock address={{ ...address, country: countryName(address.country, locale) }} />
      </CardBody>
      <CardFooter>
        <Button
          variant="secondary"
          size="sm"
          onClick={onEdit}
          icon={<Pencil aria-hidden="true" />}
          aria-label={t("account.addresses.editNamed", { label })}
        >
          {t("common.edit")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDelete}
          icon={<Trash2 aria-hidden="true" />}
          className="text-danger hover:bg-danger-soft hover:text-danger"
          aria-label={t("account.addresses.deleteNamed", { label })}
        >
          {t("common.delete")}
        </Button>
      </CardFooter>
    </Card>
  );
}
