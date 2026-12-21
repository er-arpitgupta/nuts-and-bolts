import type { ReactElement, ReactNode } from "react";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router";

/**
 * Renders a component inside a memory router and a fresh QueryClient (no retries), the way the app
 * provides them. Returns Testing Library queries plus a `user` for interactions.
 */
export function renderWithProviders(
  ui: ReactElement,
  { route = "/", path = "*" }: { route?: string; path?: string } = {}
) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(
    [
      { path, element: ui },
      { path: "*", element: <div data-testid="other-route" /> },
    ],
    {
      initialEntries: [route],
    }
  );
  const Wrapper = ({ children }: { children?: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return {
    user: userEvent.setup(),
    router,
    queryClient,
    ...render(<RouterProvider router={router} />, { wrapper: Wrapper }),
  };
}
