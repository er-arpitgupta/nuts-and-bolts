import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Check, ClipboardList, FileUp, Keyboard } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { param, useUrlState } from "@nb/platform/hooks/useUrlState";
import { useDebouncedValue } from "@nb/platform/hooks/useDebouncedValue";
import { toCsv } from "@nb/platform/lib/csv";
import { downloadText } from "@nb/platform/lib/download";
import { openCart, useUiStore } from "@nb/platform/model/ui-store";
import { Card, ErrorState, PageContainer, PageHeader, Tabs, toast } from "@nb/ui";
import { cartActions } from "@/entities/cart";
import { useCatalog } from "@/entities/product";
import { useCurrentUser } from "@/entities/user";
import { SaveAsListDialog } from "@/features/lists/SaveAsListDialog";
import {
  entriesFromEntryRows,
  orderableLines,
  parseCsvText,
  parsePastedText,
  summarize,
  validateEntries,
  type EntryRow,
  type RawEntry,
} from "./model/parse";
import { INITIAL_ROWS, blankRows } from "./model/rows";
import { CsvUpload } from "./ui/CsvUpload";
import { LineEntry } from "./ui/LineEntry";
import { PasteInput } from "./ui/PasteInput";
import { ResultsPanel } from "./ui/ResultsPanel";

const MODES = ["entry", "paste", "upload"] as const;
type Mode = (typeof MODES)[number];
const URL_SCHEMA = { mode: param.enum(MODES, "entry") };

export default function QuickOrderPage() {
  const { t, formatDate } = useI18n();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const catalog = useCatalog();
  const bumpCart = useUiStore((state) => state.bumpCart);
  const [{ mode }, setUrlState] = useUrlState(URL_SCHEMA);
  const [rows, setRows] = useState<EntryRow[]>(() => blankRows(INITIAL_ROWS));
  const [pasteText, setPasteText] = useState("");
  const [upload, setUpload] = useState<{ name: string; entries: RawEntry[] } | null>(null);
  const [listName, setListName] = useState<string | null>(null);
  const debouncedPaste = useDebouncedValue(pasteText, 250);
  usePageMeta({
    title: t("quickOrder.title"),
    description: t("quickOrder.description"),
    noIndex: true,
  });

  const pasteEntries = useMemo(() => parsePastedText(debouncedPaste), [debouncedPaste]);
  const entries = useMemo(() => {
    if (mode === "paste") return pasteEntries;
    if (mode === "upload") return upload?.entries ?? [];
    return entriesFromEntryRows(rows, catalog.products);
  }, [mode, pasteEntries, upload, rows, catalog.products]);
  const lines = useMemo(
    () => validateEntries(entries, catalog.products),
    [entries, catalog.products]
  );
  const summary = summarize(lines);
  const items = orderableLines(lines);

  const example = useMemo(() => {
    const sample = catalog.products.filter((product) => product.stock > 0).slice(0, 4);
    if (sample.length < 3) return "";
    const [first, second, third] = sample;
    return [
      `${first!.sku}, ${first!.moq * 2}`,
      `${second!.sku.toLowerCase()}\t${second!.moq}`,
      `${third!.sku} 1`,
      `${first!.sku}, ${first!.moq}`,
      "XYZ-000-UNKNOWN, 5",
    ].join("\n");
  }, [catalog.products]);

  if (!user) return null;

  const resetInput = () => {
    if (mode === "entry") setRows(blankRows(INITIAL_ROWS));
    else if (mode === "paste") setPasteText("");
    else setUpload(null);
  };

  const addToCart = () => {
    if (!items.length) return;
    cartActions.merge(user.id, items, catalog.products);
    bumpCart();
    toast.success(t("cart.addedLines", { count: items.length }), {
      action: { label: t("cart.viewCart"), onClick: () => void navigate("/cart") },
    });
    resetInput();
    openCart();
  };

  const downloadTemplate = () => {
    const sample = catalog.products.slice(0, 3).map((product) => [product.sku, product.moq]);
    downloadText(
      "quick-order-template.csv",
      toCsv([[t("quickOrder.template.sku"), t("quickOrder.template.quantity")], ...sample])
    );
  };

  const quoteHref = `/account/quotes/new?items=${items.map((item) => `${item.productId}:${item.quantity}`).join(",")}`;

  const tabs = [
    {
      value: "entry" as Mode,
      label: (
        <>
          <Keyboard className="size-4" aria-hidden="true" />
          {t("quickOrder.mode.entry")}
        </>
      ),
      content: <LineEntry rows={rows} onRowsChange={setRows} byId={catalog.byId} />,
    },
    {
      value: "paste" as Mode,
      label: (
        <>
          <ClipboardList className="size-4" aria-hidden="true" />
          {t("quickOrder.mode.paste")}
        </>
      ),
      content: (
        <PasteInput
          value={pasteText}
          onChange={setPasteText}
          lineCount={pasteEntries.length}
          example={example}
        />
      ),
    },
    {
      value: "upload" as Mode,
      label: (
        <>
          <FileUp className="size-4" aria-hidden="true" />
          {t("quickOrder.mode.upload")}
        </>
      ),
      content: (
        <CsvUpload
          file={upload ? { name: upload.name, rows: upload.entries.length } : null}
          onFile={(name, text) => {
            const parsed = parseCsvText(text);
            if (!parsed.length) return false;
            setUpload({ name, entries: parsed });
            return true;
          }}
          onRemove={() => setUpload(null)}
          onDownloadTemplate={downloadTemplate}
        />
      ),
    },
  ];

  const tips = [
    "quickOrder.tips.case",
    "quickOrder.tips.merge",
    "quickOrder.tips.packs",
    "quickOrder.tips.tiers",
  ] as const;

  return (
    <PageContainer>
      <PageHeader
        title={t("quickOrder.title")}
        description={t("quickOrder.description")}
        breadcrumbs={[{ label: t("nav.home"), to: "/" }, { label: t("quickOrder.title") }]}
      />

      {catalog.isError ? (
        <ErrorState onRetry={() => void catalog.refetch()} />
      ) : (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <Card className="p-4 sm:p-6">
              <Tabs
                tabs={tabs}
                value={mode}
                onValueChange={(next) => setUrlState({ mode: next }, { replace: true })}
                label={t("quickOrder.modes")}
              />
            </Card>
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-fg">{t("quickOrder.tips.title")}</h2>
              <ul className="mt-3 flex flex-col gap-2.5 text-sm text-fg-muted">
                {tips.map((tip) => (
                  <li key={tip} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    {t(tip)}
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <ResultsPanel
            lines={lines}
            summary={summary}
            onAddToCart={addToCart}
            onSaveAsList={() =>
              setListName(t("quickOrder.listName", { date: formatDate(new Date()) }))
            }
            quoteHref={quoteHref}
          />
        </div>
      )}

      <SaveAsListDialog
        open={listName !== null}
        onClose={() => setListName(null)}
        items={items}
        defaultName={listName ?? ""}
      />
    </PageContainer>
  );
}
