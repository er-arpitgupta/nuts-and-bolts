import {
  BadgePercent,
  ClipboardCheck,
  CreditCard,
  FileText,
  ListChecks,
  MapPin,
  MessageSquareQuote,
  Rocket,
  ShieldCheck,
  Truck,
  Zap,
} from "lucide-react";
import type { HelpConfig } from "@nb/commerce/help";

/**
 * Trade help-centre topics. All text lives in the `help.*` strings:
 * `help.topic.<topic>.title|description` and `help.faq.<topic>.<question>.q|a`.
 * Answers may contain link tags (e.g. `<lists>Requisition lists</lists>`) mapped in HELP_LINKS.
 */
export const HELP_TOPICS = [
  {
    id: "getting-started",
    icon: Rocket,
    questions: ["account", "status", "prices", "roles", "demo"],
  },
  { id: "pricing", icon: BadgePercent, questions: ["tiers", "moq", "packs", "currency"] },
  { id: "quick-order", icon: Zap, questions: ["what", "paste", "quantities"] },
  {
    id: "quotes",
    icon: MessageSquareQuote,
    questions: ["request", "response", "accept", "decline"],
  },
  {
    id: "approvals",
    icon: ClipboardCheck,
    questions: ["limit", "pending", "approve", "change-limit"],
  },
  { id: "invoices", icon: FileText, questions: ["terms", "find", "credit", "overdue"] },
  { id: "lists", icon: ListChecks, questions: ["what", "favourites", "share", "order", "export"] },
  { id: "branches", icon: MapPin, questions: ["where", "pickup", "preferred", "stock"] },
  {
    id: "shipping",
    icon: Truck,
    questions: ["options", "leadtime", "backorder", "returns", "track"],
  },
  { id: "payments", icon: CreditCard, questions: ["methods", "po", "tax", "currency"] },
  { id: "account", icon: ShieldCheck, questions: ["signin", "forgot", "change", "colleagues"] },
] as const satisfies HelpConfig["topics"];

/** Internal links available to answers as `<tag>text</tag>`. */
export const HELP_LINKS: Record<string, string> = {
  register: "/register",
  status: "/register/status",
  login: "/login",
  forgot: "/forgot-password",
  profile: "/account/profile",
  preferences: "/account/preferences",
  company: "/account/company",
  users: "/admin/users",
  quickorder: "/quick-order",
  quotes: "/account/quotes",
  newquote: "/account/quotes/new",
  approvals: "/account/approvals",
  invoices: "/account/invoices",
  orders: "/account/orders",
  lists: "/account/lists",
  branches: "/contact#branches",
  contact: "/contact",
};

export const HELP_CONFIG: HelpConfig = {
  topics: HELP_TOPICS,
  popular: ["pricing", "quotes", "invoices", "shipping"],
  links: HELP_LINKS,
};
