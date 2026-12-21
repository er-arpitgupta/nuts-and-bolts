import {
  Copy,
  Download,
  MoreHorizontal,
  Pencil,
  RefreshCcw,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button, MenuItem, MenuSeparator, Popover } from "@nb/ui";

/** Header actions of a list: cart actions as buttons, the rest in a "More" menu. */
export function ListActions({
  isOwner,
  empty,
  priced,
  onEdit,
  onAddToCart,
  onReplaceCart,
  onExport,
  onDuplicate,
  onDelete,
}: {
  isOwner: boolean;
  empty: boolean;
  priced: boolean;
  onEdit: () => void;
  onAddToCart: () => void;
  onReplaceCart: () => void;
  onExport: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <Popover
        role="menu"
        label={t("common.moreActions")}
        trigger={(props) => (
          <Button {...props} variant="secondary" icon={<MoreHorizontal aria-hidden="true" />}>
            {t("common.more")}
          </Button>
        )}
      >
        {(close) => {
          const select = (action: () => void) => () => {
            close();
            action();
          };
          return (
            <>
              {isOwner && (
                <MenuItem icon={<Pencil aria-hidden="true" />} onSelect={select(onEdit)}>
                  {t("lists.editDetails")}
                </MenuItem>
              )}
              <MenuItem
                icon={<Download aria-hidden="true" />}
                disabled={empty}
                onSelect={select(onExport)}
              >
                {t("common.exportCsv")}
              </MenuItem>
              <MenuItem icon={<Copy aria-hidden="true" />} onSelect={select(onDuplicate)}>
                {t("lists.duplicate")}
              </MenuItem>
              {isOwner && (
                <>
                  <MenuSeparator />
                  <MenuItem danger icon={<Trash2 aria-hidden="true" />} onSelect={select(onDelete)}>
                    {t("lists.delete")}
                  </MenuItem>
                </>
              )}
            </>
          );
        }}
      </Popover>
      <Button
        variant="secondary"
        onClick={onReplaceCart}
        disabled={empty || !priced}
        icon={<RefreshCcw aria-hidden="true" />}
      >
        {t("lists.replaceCart")}
      </Button>
      <Button
        onClick={onAddToCart}
        disabled={empty || !priced}
        icon={<ShoppingCart aria-hidden="true" />}
      >
        {t("lists.addAllToCart")}
      </Button>
    </>
  );
}
