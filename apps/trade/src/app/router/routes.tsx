import type { ComponentType } from "react";
import { createBrowserRouter, Navigate, Outlet, type RouteObject } from "react-router";
import { GuestOnly, RequireAuth, RequirePermission } from "@/features/auth/guards";
import type { Permission } from "@/entities/user";
import RouteErrorPage from "@nb/commerce/errors/RouteErrorPage";
import { AccountLayout } from "../layouts/AccountLayout";
import { AuthLayout } from "../layouts/AuthLayout";
import { RootLayout } from "../layouts/RootLayout";
import { LegacyOrderRedirect, PageFallback } from "./route-elements";

/** Route-level code splitting: each page is its own chunk, loaded when first visited. */
const page =
  (load: () => Promise<{ default: ComponentType }>) =>
  async (): Promise<Pick<RouteObject, "Component">> => ({ Component: (await load()).default });

const authed = (children: RouteObject[]): RouteObject => ({
  element: (
    <RequireAuth>
      <Outlet />
    </RequireAuth>
  ),
  children,
});

const permitted = (permission: Permission | "superAdmin", route: RouteObject): RouteObject => ({
  element: (
    <RequirePermission permission={permission}>
      <Outlet />
    </RequirePermission>
  ),
  children: [route],
});

const redirect = (from: string, to: string): RouteObject => ({
  path: from,
  element: <Navigate to={to} replace />,
});

const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <PageFallback />,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, lazy: page(() => import("@/pages/home/HomePage")) },
          { path: "products", lazy: page(() => import("@/pages/catalog/CatalogPage")) },
          { path: "category/:category", lazy: page(() => import("@/pages/catalog/CatalogPage")) },
          { path: "search", lazy: page(() => import("@/pages/catalog/CatalogPage")) },
          {
            path: "product/:productId/:slug?",
            lazy: page(() => import("@/pages/product/ProductPage")),
          },
          { path: "compare", lazy: page(() => import("@/pages/compare/ComparePage")) },
          { path: "help", lazy: page(() => import("@/pages/help/HelpPage")) },
          { path: "contact", lazy: page(() => import("@/pages/contact/ContactPage")) },
          authed([
            { path: "quick-order", lazy: page(() => import("@/pages/quick-order/QuickOrderPage")) },
            { path: "cart", lazy: page(() => import("@/pages/cart/CartPage")) },
            { path: "checkout", lazy: page(() => import("@/pages/checkout/CheckoutPage")) },
            {
              path: "checkout/confirmation/:orderNumber",
              lazy: page(() => import("@/pages/checkout/OrderConfirmationPage")),
            },
          ]),
          {
            path: "account",
            element: <AccountLayout />,
            children: [
              { index: true, lazy: page(() => import("@/pages/account/DashboardPage")) },
              { path: "orders", lazy: page(() => import("@/pages/orders/OrdersPage")) },
              {
                path: "orders/:orderNumber",
                lazy: page(() => import("@/pages/orders/OrderDetailPage")),
              },
              { path: "quotes", lazy: page(() => import("@/pages/quotes/QuotesPage")) },
              { path: "quotes/new", lazy: page(() => import("@/pages/quotes/NewQuotePage")) },
              {
                path: "quotes/:quoteId",
                lazy: page(() => import("@/pages/quotes/QuoteDetailPage")),
              },
              { path: "invoices", lazy: page(() => import("@/pages/invoices/InvoicesPage")) },
              {
                path: "invoices/:invoiceId",
                lazy: page(() => import("@/pages/invoices/InvoiceDetailPage")),
              },
              permitted("approveOrders", {
                path: "approvals",
                lazy: page(() => import("@/pages/approvals/ApprovalsPage")),
              }),
              { path: "lists", lazy: page(() => import("@/pages/lists/ListsPage")) },
              { path: "lists/:listId", lazy: page(() => import("@/pages/lists/ListDetailPage")) },
              { path: "profile", lazy: page(() => import("@/pages/account/ProfilePage")) },
              { path: "addresses", lazy: page(() => import("@/pages/account/AddressesPage")) },
              { path: "company", lazy: page(() => import("@/pages/account/CompanyPage")) },
              { path: "preferences", lazy: page(() => import("@/pages/account/PreferencesPage")) },
              {
                path: "notifications",
                lazy: page(() => import("@/pages/account/NotificationsPage")),
              },
            ],
          },
          {
            path: "admin",
            element: <AccountLayout />,
            children: [
              { index: true, element: <Navigate to="/admin/users" replace /> },
              permitted("manageCompanyUsers", {
                path: "users",
                lazy: page(() => import("@/pages/admin/UsersPage")),
              }),
              permitted("superAdmin", {
                path: "quotes",
                lazy: page(() => import("@/pages/admin/QuoteRequestsPage")),
              }),
              permitted("superAdmin", {
                path: "orders",
                lazy: page(() => import("@/pages/admin/AdminOrdersPage")),
              }),
              permitted("superAdmin", {
                path: "companies",
                lazy: page(() => import("@/pages/admin/CompaniesPage")),
              }),
              permitted("superAdmin", {
                path: "applications",
                lazy: page(() => import("@/pages/admin/ApplicationsPage")),
              }),
              permitted("superAdmin", {
                path: "applications/:applicationId",
                lazy: page(() => import("@/pages/admin/ApplicationDetailPage")),
              }),
            ],
          },
          // Favourites are a requisition list now ("Favourites", migrated at start-up).
          redirect("favorites", "/account/lists"),
          // Links from the previous version of the store.
          redirect("shop-by-category/*", "/products"),
          redirect("my-cart", "/cart"),
          redirect("my-account", "/account/profile"),
          redirect("my-orders", "/account/orders"),
          { path: "my-orders/:orderNumber", element: <LegacyOrderRedirect /> },
          redirect("saved-carts", "/account/lists"),
          redirect("saved-cart", "/account/lists"),
          redirect("manage-users", "/admin/users"),
          redirect("help-center", "/help"),
          redirect("contact-us", "/contact"),
          { path: "*", lazy: page(() => import("@nb/commerce/errors/NotFoundPage")) },
        ],
      },
    ],
  },
  {
    element: (
      <GuestOnly>
        <AuthLayout />
      </GuestOnly>
    ),
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <PageFallback />,
    children: [
      { path: "login", lazy: page(() => import("@/pages/auth/LoginPage")) },
      // The application form is long: the auth layout gives it a wider column.
      {
        path: "register",
        handle: { authWidth: "wide" },
        lazy: page(() => import("@/pages/auth/RegisterPage")),
      },
      {
        path: "register/status",
        lazy: page(() => import("@/pages/auth/ApplicationStatusPage")),
      },
      { path: "forgot-password", lazy: page(() => import("@/pages/auth/ForgotPasswordPage")) },
      redirect("create-account", "/register"),
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
