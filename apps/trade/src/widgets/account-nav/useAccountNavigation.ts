import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Building2,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  ListChecks,
  MapPin,
  MessageSquareQuote,
  Package,
  Settings2,
  ShieldCheck,
  Truck,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";
import { useI18n } from "@nb/platform/i18n";
import { usePendingApplicationCount } from "@/entities/application/model/store";
import { useOrderStore } from "@/entities/order";
import { useUnreadCount } from "@/entities/notification";
import { usePermissions, type Permission } from "@/entities/user";
import { useQuoteStore } from "@/entities/quote";

interface NavLinkItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  end?: boolean;
}

interface NavSection {
  id: string;
  label: string;
  items: NavLinkItem[];
}

type Requirement = Permission | "superAdmin" | null;

/** Account and admin navigation, filtered by the user's permissions, with live counts. */
export function useAccountNavigation(): NavSection[] {
  const { t } = useI18n();
  const { user, can, isSuperAdmin } = usePermissions();
  const unread = useUnreadCount(user?.id);
  const pendingApprovals = useOrderStore((state) =>
    user
      ? state.orders.filter(
          (order) =>
            order.status === "pending_approval" &&
            order.userId !== user.id &&
            (isSuperAdmin || order.companyId === user.companyId)
        ).length
      : 0
  );
  const openQuoteRequests = useQuoteStore((state) =>
    isSuperAdmin ? state.quotes.filter((quote) => quote.status === "requested").length : 0
  );
  const pendingApplications = usePendingApplicationCount(isSuperAdmin);
  if (!user) return [];

  const allowed = (requirement: Requirement) =>
    requirement === null ? true : requirement === "superAdmin" ? isSuperAdmin : can(requirement);

  const sections: Array<{
    id: string;
    label: string;
    items: Array<NavLinkItem & { requires?: Requirement }>;
  }> = [
    {
      id: "purchasing",
      label: t("nav.section.purchasing"),
      items: [
        { to: "/account", label: t("nav.dashboard"), icon: LayoutDashboard, end: true },
        { to: "/account/orders", label: t("nav.orders"), icon: Package },
        { to: "/account/quotes", label: t("nav.quotes"), icon: MessageSquareQuote },
        { to: "/account/invoices", label: t("nav.invoices"), icon: FileText },
        {
          to: "/account/approvals",
          label: t("nav.approvals"),
          icon: ClipboardCheck,
          requires: "approveOrders",
          badge: pendingApprovals,
        },
        { to: "/account/lists", label: t("nav.lists"), icon: ListChecks },
      ],
    },
    {
      id: "account",
      label: t("nav.section.account"),
      items: [
        { to: "/account/profile", label: t("nav.profile"), icon: UserCog },
        { to: "/account/addresses", label: t("nav.addresses"), icon: MapPin },
        { to: "/account/company", label: t("nav.company"), icon: Building2 },
        { to: "/account/preferences", label: t("nav.preferences"), icon: Settings2 },
        { to: "/account/notifications", label: t("nav.notifications"), icon: Bell, badge: unread },
      ],
    },
    {
      id: "admin",
      label: t("nav.section.admin"),
      items: [
        {
          to: "/admin/users",
          label: t("nav.adminUsers"),
          icon: Users,
          requires: "manageCompanyUsers",
        },
        {
          to: "/admin/applications",
          label: t("nav.adminApplications"),
          icon: UserPlus,
          requires: "superAdmin",
          badge: pendingApplications,
        },
        {
          to: "/admin/quotes",
          label: t("nav.adminQuotes"),
          icon: ShieldCheck,
          requires: "superAdmin",
          badge: openQuoteRequests,
        },
        { to: "/admin/orders", label: t("nav.adminOrders"), icon: Truck, requires: "superAdmin" },
        {
          to: "/admin/companies",
          label: t("nav.adminCompanies"),
          icon: Building2,
          requires: "superAdmin",
        },
      ],
    },
  ];

  return sections
    .map((section) => ({
      id: section.id,
      label: section.label,
      items: section.items
        .filter((item) => allowed(item.requires ?? null))
        .map(({ requires: _requires, ...item }) => item),
    }))
    .filter((section) => section.items.length > 0);
}
