import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { newUserRecord, useAccountsStore, useSessionStore } from "@/entities/user";
import { RequireAuth } from "./guards";
import { useSignOut } from "./useSignOut";

function SignOutButton() {
  const signOut = useSignOut();
  return (
    <button type="button" onClick={() => void signOut()}>
      Sign out
    </button>
  );
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      // Lazy like the real routes: the router commits the move in a transition after loading.
      { path: "/", lazy: async () => ({ Component: () => <h1>Home</h1> }) },
      { path: "/login", element: <h1>Login</h1> },
      {
        path: "/account",
        element: (
          <RequireAuth>
            <SignOutButton />
          </RequireAuth>
        ),
      },
    ],
    { initialEntries: [path] }
  );
  render(<RouterProvider router={router} />);
  return router;
}

function signIn() {
  const user = newUserRecord({ id: "u1", name: "Ada", email: "ada@x.test", companyId: "c1" });
  useAccountsStore.setState({ users: [user] });
  useSessionStore.getState().setSession({ userId: "u1", expiresAt: Date.now() + 60_000 });
}

describe("RequireAuth", () => {
  it("sends guests to the login page with a redirect back", async () => {
    const router = renderAt("/account?tab=orders");
    expect(await screen.findByRole("heading", { name: "Login" })).toBeInTheDocument();
    expect(router.state.location.search).toBe(
      `?redirect=${encodeURIComponent("/account?tab=orders")}`
    );
  });

  it("signing out on a private page goes home, not to the login page", async () => {
    signIn();
    const router = renderAt("/account");
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("heading", { name: "Home" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
    expect(useSessionStore.getState().session).toBeNull();
  });
});
