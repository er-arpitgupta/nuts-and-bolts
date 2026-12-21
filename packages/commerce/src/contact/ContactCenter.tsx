import { useState, type ComponentProps, type ReactNode } from "react";
import { MessageSquareText } from "lucide-react";
import { APP_NAME } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { usePageMeta } from "@nb/platform/hooks/usePageMeta";
import { Card, CardHeader, PageContainer, PageHeader } from "@nb/ui";
import { BranchList } from "../location/BranchList";
import { ContactForm, type SentMessage } from "./ContactForm";
import { ContactSuccess } from "./ContactSuccess";
import { SupportCards } from "./SupportCards";

/**
 * Contact page: the form (then a confirmation with the ticket reference), the support sidebar
 * (`supportExtra` adds channel cards such as the account manager) and the branch locator.
 */
export function ContactCenter({
  topics,
  showCompany,
  defaults,
  supportExtra,
  preferredBranchId,
}: Pick<ComponentProps<typeof ContactForm>, "topics" | "showCompany" | "defaults"> & {
  supportExtra?: ReactNode;
  preferredBranchId?: string | null;
}) {
  const { t } = useI18n();
  usePageMeta({
    title: t("contact.title"),
    description: t("contact.metaDescription", { app: APP_NAME }),
    canonicalPath: "/contact",
  });
  const [sent, setSent] = useState<SentMessage | null>(null);
  const [formKey, setFormKey] = useState(0);

  return (
    <PageContainer>
      <PageHeader
        breadcrumbs={[{ label: t("common.home"), to: "/" }, { label: t("contact.title") }]}
        title={t("contact.title")}
        description={t("contact.description")}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
        <Card>
          {sent ? (
            <ContactSuccess
              message={sent}
              onReset={() => {
                setSent(null);
                setFormKey((key) => key + 1);
              }}
            />
          ) : (
            <>
              <CardHeader
                title={
                  <span className="inline-flex items-center gap-2">
                    <MessageSquareText className="size-5 text-primary" aria-hidden="true" />
                    {t("contact.form.title")}
                  </span>
                }
                description={t("contact.form.description")}
              />
              <div className="p-5">
                <ContactForm
                  key={formKey}
                  topics={topics}
                  showCompany={showCompany}
                  defaults={defaults}
                  onSent={setSent}
                />
              </div>
            </>
          )}
        </Card>
        <SupportCards>{supportExtra}</SupportCards>
      </div>
      <BranchList preferredId={preferredBranchId} />
    </PageContainer>
  );
}
