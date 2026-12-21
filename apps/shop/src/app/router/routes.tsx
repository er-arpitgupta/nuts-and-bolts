import type { ComponentType } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import RouteErrorPage from "@nb/commerce/errors/RouteErrorPage";
import { AccountLayout } from "../layouts/AccountLayout";
import { AdminLayout } from "../layouts/AdminLayout";
import { AuthLayout } from "../layouts/AuthLayout";
import { RootLayout } from "../layouts/RootLayout";
import { PageFallback } from "./route-elements";

/** Route-level code splitting: each page is its own chunk, loaded when first visited. */
const page =
  (load: () => Promise<{ default: ComponentType }>) =>
  async (): Promise<Pick<RouteObject, "Component">> => ({ Component: (await load()).default });

const redirect = (from: string, to: string): RouteObject => ({
  path: from,
  element: <Navigate to={to} replace />,
});

/**
 * Every route of the Shop. Shared file: change it with small, targeted edits only (several slices
 * are built in parallel).
 */
const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <PageFallback />,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          // Discovery
          { index: true, lazy: page(() => import("@/pages/home/HomePage")) },
          { path: "products", lazy: page(() => import("@/pages/catalog/CatalogPage")) },
          { path: "category/:category", lazy: page(() => import("@/pages/catalog/CatalogPage")) },
          { path: "search", lazy: page(() => import("@/pages/catalog/CatalogPage")) },
          { path: "deals", lazy: page(() => import("@/pages/collections/DealsPage")) },
          { path: "new", lazy: page(() => import("@/pages/collections/NewArrivalsPage")) },
          { path: "bestsellers", lazy: page(() => import("@/pages/collections/BestSellersPage")) },
          {
            path: "product/:productId/:slug?",
            lazy: page(() => import("@/pages/product/ProductPage")),
          },
          { path: "compare", lazy: page(() => import("@/pages/compare/ComparePage")) },

          // Cart, checkout and guest services
          { path: "cart", lazy: page(() => import("@/pages/cart/CartPage")) },
          { path: "checkout", lazy: page(() => import("@/pages/checkout/CheckoutPage")) },
          {
            path: "checkout/confirmation/:orderNumber",
            lazy: page(() => import("@/pages/checkout/OrderConfirmationPage")),
          },
          { path: "wishlist", lazy: page(() => import("@/pages/wishlist/WishlistPage")) },
          {
            path: "wishlist/shared/:shareId",
            lazy: page(() => import("@/pages/wishlist/SharedWishlistPage")),
          },
          { path: "order-status", lazy: page(() => import("@/pages/orders/OrderLookupPage")) },
          { path: "gift-cards", lazy: page(() => import("@/pages/gift-cards/GiftCardsPage")) },

          // Content and service
          { path: "help", lazy: page(() => import("@/pages/help/HelpPage")) },
          { path: "contact", lazy: page(() => import("@/pages/contact/ContactPage")) },
          { path: "stores", lazy: page(() => import("@/pages/stores/StoresPage")) },
          { path: "blog", lazy: page(() => import("@/pages/blog/BlogPage")) },
          { path: "blog/:slug", lazy: page(() => import("@/pages/blog/BlogPostPage")) },
          { path: "lookbook", lazy: page(() => import("@/pages/blog/LookbookPage")) },
          { path: "policies/:policy", lazy: page(() => import("@/pages/policies/PolicyPage")) },
          { path: "registry", lazy: page(() => import("@/pages/registry/RegistryPage")) },
          {
            path: "registry/:registryId",
            lazy: page(() => import("@/pages/registry/RegistryDetailPage")),
          },
          { path: "r/:code", lazy: page(() => import("@/pages/affiliate/AffiliateLandingPage")) },

          // Account
          {
            path: "account",
            element: <AccountLayout />,
            children: [
              { index: true, lazy: page(() => import("@/pages/account/AccountOverviewPage")) },
              { path: "orders", lazy: page(() => import("@/pages/orders/OrdersPage")) },
              {
                path: "orders/:orderNumber",
                lazy: page(() => import("@/pages/orders/OrderDetailPage")),
              },
              { path: "returns", lazy: page(() => import("@/pages/returns/ReturnsPage")) },
              {
                path: "returns/new/:orderNumber",
                lazy: page(() => import("@/pages/returns/NewReturnPage")),
              },
              { path: "loyalty", lazy: page(() => import("@/pages/loyalty/LoyaltyPage")) },
              {
                path: "subscriptions",
                lazy: page(() => import("@/pages/account/SubscriptionsPage")),
              },
              { path: "registry", lazy: page(() => import("@/pages/registry/MyRegistryPage")) },
              { path: "reviews", lazy: page(() => import("@/pages/reviews/MyReviewsPage")) },
              { path: "alerts", lazy: page(() => import("@/pages/alerts/AlertsPage")) },
              { path: "profile", lazy: page(() => import("@/pages/account/ProfilePage")) },
              { path: "addresses", lazy: page(() => import("@/pages/account/AddressesPage")) },
              { path: "payments", lazy: page(() => import("@/pages/account/PaymentMethodsPage")) },
              {
                path: "notifications",
                lazy: page(() => import("@/pages/account/NotificationsPage")),
              },
              { path: "preferences", lazy: page(() => import("@/pages/account/PreferencesPage")) },
              { path: "privacy", lazy: page(() => import("@/pages/account/PrivacyPage")) },
            ],
          },

          // Back office (store operators)
          {
            path: "admin",
            element: <AdminLayout />,
            children: [
              { index: true, lazy: page(() => import("@/pages/admin/AdminDashboardPage")) },
              { path: "orders", lazy: page(() => import("@/pages/admin/AdminOrdersPage")) },
              {
                path: "orders/:orderNumber",
                lazy: page(() => import("@/pages/admin/AdminOrderDetailPage")),
              },
              { path: "returns", lazy: page(() => import("@/pages/admin/AdminReturnsPage")) },
              { path: "reviews", lazy: page(() => import("@/pages/admin/AdminReviewsPage")) },
              { path: "promotions", lazy: page(() => import("@/pages/admin/AdminPromotionsPage")) },
              { path: "customers", lazy: page(() => import("@/pages/admin/AdminCustomersPage")) },
              { path: "analytics", lazy: page(() => import("@/pages/admin/AdminAnalyticsPage")) },
            ],
          },

          redirect("sale", "/deals"),
          redirect("new-arrivals", "/new"),
          redirect("favorites", "/wishlist"),
          redirect("track", "/order-status"),
          { path: "*", lazy: page(() => import("@nb/commerce/errors/NotFoundPage")) },
        ],
      },
    ],
  },
  {
    element: <AuthLayout />,
    errorElement: <RouteErrorPage />,
    hydrateFallbackElement: <PageFallback />,
    children: [
      { path: "login", lazy: page(() => import("@/pages/auth/LoginPage")) },
      { path: "register", lazy: page(() => import("@/pages/auth/RegisterPage")) },
      { path: "forgot-password", lazy: page(() => import("@/pages/auth/ForgotPasswordPage")) },
      redirect("signup", "/register"),
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
