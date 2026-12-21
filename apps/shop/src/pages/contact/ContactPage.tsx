import { MessageCircle } from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { Button } from "@nb/ui";
import { ContactCenter, InfoCard } from "@nb/commerce/contact";
import { useCurrentCustomer } from "@/entities/customer";
import { usePreferredStoreId } from "@/entities/store-preference";
import { openChat } from "@/features/chat/launcher";

/** Reasons a shopper gets in touch (labels: `contact.topic.<topic>`). */
const CONTACT_TOPICS = [
  "order",
  "delivery",
  "returns",
  "product",
  "payment",
  "account",
  "other",
] as const;

function ChatCard() {
  const { t } = useI18n();
  return (
    <InfoCard icon={<MessageCircle />} title={t("contact.chat.title")}>
      <p>{t("contact.chat.body")}</p>
      <Button variant="soft" size="sm" className="mt-2" onClick={openChat}>
        {t("contact.chat.open")}
      </Button>
    </InfoCard>
  );
}

export default function ContactPage() {
  const customer = useCurrentCustomer();
  const preferredStore = usePreferredStoreId();
  return (
    <ContactCenter
      topics={CONTACT_TOPICS}
      showCompany={false}
      defaults={{ name: customer?.name, email: customer?.email }}
      supportExtra={<ChatCard />}
      preferredBranchId={preferredStore}
    />
  );
}
