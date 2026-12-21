import type { LucideIcon } from "lucide-react";
import {
  Bell,
  BellRing,
  CreditCard,
  Gift,
  Heart,
  LayoutDashboard,
  MapPin,
  MessageSquareText,
  Package,
  Repeat,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Star,
  Store,
  UserRound,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { useUnreadCount } from "@nb/commerce/notification";
import { useCurrentCustomer } from "@/entities/customer";

interface AccountNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Small count shown next to the label (e.g. unread notifications). */
  badge?: number;
  /** Exact match for the active state (the overview). */
  end?: boolean;
}

interface AccountNavSection {
  id: "shopping" | "settings" | "operator";
  label: string;
  items: AccountNavItem[];
}

/** Account area navigation for the signed-in customer (header menu, mobile menu, sidebar). */
export function useAccountNavigation(): AccountNavSection[] {
  const { t } = useI18n();
  const customer = useCurrentCustomer();
  const unread = useUnreadCount(customer?.id ?? null);
  if (!customer) return [];
  const sections: AccountNavSection[] = [
    {
      id: "shopping",
      label: t("shell.section.shopping"),
      items: [
        { to: "/account", label: t("shell.overview"), icon: LayoutDashboard, end: true },
        { to: "/account/orders", label: t("shell.orders"), icon: Package },
        { to: "/account/returns", label: t("shell.returns"), icon: RotateCcw },
        { to: "/wishlist", label: t("shell.wishlist"), icon: Heart },
        { to: "/account/loyalty", label: t("shell.rewards"), icon: Star },
        { to: "/account/subscriptions", label: t("shell.subscriptions"), icon: Repeat },
        { to: "/account/registry", label: t("shell.registry"), icon: Gift },
        { to: "/account/reviews", label: t("shell.myReviews"), icon: MessageSquareText },
        { to: "/account/alerts", label: t("shell.alerts"), icon: BellRing },
      ],
    },
    {
      id: "settings",
      label: t("shell.section.settings"),
      items: [
        { to: "/account/profile", label: t("shell.profile"), icon: UserRound },
        { to: "/account/addresses", label: t("shell.addresses"), icon: MapPin },
        { to: "/account/payments", label: t("shell.payments"), icon: CreditCard },
        {
          to: "/account/notifications",
          label: t("shell.notifications"),
          icon: Bell,
          badge: unread || undefined,
        },
        { to: "/account/preferences", label: t("shell.preferences"), icon: Settings2 },
        { to: "/account/privacy", label: t("shell.privacy"), icon: ShieldCheck },
      ],
    },
  ];
  if (customer.isOperator)
    sections.push({
      id: "operator",
      label: t("shell.section.operator"),
      items: [{ to: "/admin", label: t("shell.backOffice"), icon: Store }],
    });
  return sections;
}
