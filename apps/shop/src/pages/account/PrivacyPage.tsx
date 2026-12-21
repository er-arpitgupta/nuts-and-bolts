import { useState } from "react";
import { useNavigate } from "react-router";
import { Cookie, Download, ShieldAlert, Trash2 } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { downloadText } from "@nb/platform/lib/download";
import { toDateInputValue } from "@nb/platform/lib/date";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  Field,
  Input,
  PageHeader,
  toast,
} from "@nb/ui";
import { useConsentStore } from "@/entities/consent";
import { useCurrentCustomer } from "@/entities/customer";
import {
  deleteCustomerAccount,
  exportCustomerData,
  isConfirmationWord,
} from "@/features/account-privacy/privacy";

export default function PrivacyPage() {
  const { t, locale } = useI18n();
  usePageMeta({ title: t("account.privacy.title"), noIndex: true });
  const navigate = useNavigate();
  const customer = useCurrentCustomer()!;
  const consent = useConsentStore();
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState("");
  const word = t("account.privacy.delete.word");
  const confirmed = isConfirmationWord(typed, word, locale);

  const download = () => {
    const now = new Date();
    const data = exportCustomerData(customer, now);
    downloadText(
      `nuts-and-bolts-shop-data-${toDateInputValue(now)}.json`,
      JSON.stringify(data, null, 2),
      "application/json;charset=utf-8"
    );
    toast.success(t("account.privacy.download.done"));
  };

  const confirmDelete = () => {
    if (!confirmed) return;
    if (deleteCustomerAccount(customer)) {
      toast.success(t("account.privacy.delete.done"));
      void navigate("/", { replace: true });
    }
  };

  const choices = [
    { key: "analytics", label: t("account.privacy.cookies.analytics"), on: consent.analytics },
    { key: "marketing", label: t("account.privacy.cookies.marketing"), on: consent.marketing },
    {
      key: "personalization",
      label: t("account.privacy.cookies.personalization"),
      on: consent.personalization,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("account.privacy.title")}
        description={t("account.privacy.description")}
      />
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader
            title={t("account.privacy.download.title")}
            description={t("account.privacy.download.body")}
          />
          <CardBody>
            <Button variant="secondary" icon={<Download aria-hidden="true" />} onClick={download}>
              {t("account.privacy.download.button")}
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={t("account.privacy.cookies.title")}
            description={t("account.privacy.cookies.body")}
          />
          <CardBody className="flex flex-col gap-4">
            <dl className="grid gap-2 sm:grid-cols-3">
              {choices.map((choice) => (
                <div
                  key={choice.key}
                  className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-sm"
                >
                  <dt className="text-fg">{choice.label}</dt>
                  <dd>
                    <Badge tone={choice.on ? "success" : "neutral"}>
                      {choice.on
                        ? t("account.privacy.cookies.on")
                        : t("account.privacy.cookies.off")}
                    </Badge>
                  </dd>
                </div>
              ))}
            </dl>
            <Button
              variant="secondary"
              icon={<Cookie aria-hidden="true" />}
              className="self-start"
              onClick={() => useConsentStore.getState().reset()}
            >
              {t("account.privacy.cookies.button")}
            </Button>
          </CardBody>
        </Card>

        <Card className="border-danger/30">
          <CardHeader
            title={t("account.privacy.delete.title")}
            description={t("account.privacy.delete.body")}
          />
          <CardBody>
            {customer.isOperator ? (
              <Alert tone="info">{t("account.privacy.delete.operator")}</Alert>
            ) : (
              <Button
                variant="danger"
                icon={<Trash2 aria-hidden="true" />}
                onClick={() => setDeleting(true)}
              >
                {t("account.privacy.delete.button")}
              </Button>
            )}
          </CardBody>
        </Card>
      </div>

      <Dialog
        open={deleting}
        onClose={() => {
          setDeleting(false);
          setTyped("");
        }}
        size="sm"
        title={t("account.privacy.delete.confirmTitle")}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setDeleting(false);
                setTyped("");
              }}
            >
              {t("common.cancel")}
            </Button>
            <Button variant="danger" disabled={!confirmed} onClick={confirmDelete}>
              {t("account.privacy.delete.button")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="flex items-start gap-2 text-sm text-fg-muted">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
            {t("account.privacy.delete.confirmBody", { word })}
          </p>
          <Field label={t("account.privacy.delete.confirmLabel", { word })}>
            <Input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
            />
          </Field>
        </div>
      </Dialog>
    </>
  );
}
