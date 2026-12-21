import { describe, expect, it } from "vitest";
import { hashPassword } from "@nb/commerce/account";
import { useApplicationStore } from "@/entities/application/model/store";
import { newUserRecord } from "@/entities/user/api/auth";
import { useAccountsStore } from "@/entities/user/model/store";
import { applicationRecord } from "@/test/applications";
import { signIn } from "./sign-in";

describe("signIn", () => {
  it("signs in with the right password", async () => {
    const user = newUserRecord({
      name: "Bea",
      email: "bea@acme.example",
      companyId: "acme",
      passwordHash: await hashPassword("buyer1234"),
    });
    useAccountsStore.setState({ users: [user], companies: [] });
    expect(await signIn({ email: "bea@acme.example", password: "buyer1234" })).toMatchObject({
      ok: true,
    });
    expect(await signIn({ email: "bea@acme.example", password: "wrong1234" })).toEqual({
      ok: false,
      error: "auth.invalidCredentials",
    });
  });

  it("tells applicants that their trade-account application is not approved yet", async () => {
    useApplicationStore.getState().add(applicationRecord());
    expect(await signIn({ email: "maria@harborview.example", password: "anything1" })).toEqual({
      ok: false,
      error: "auth.applicationPending",
    });

    useApplicationStore
      .getState()
      .update("app-1", (current) => ({ ...current, status: "rejected" }));
    expect(await signIn({ email: "maria@harborview.example", password: "anything1" })).toEqual({
      ok: false,
      error: "auth.applicationRejected",
    });

    expect(await signIn({ email: "nobody@example.com", password: "anything1" })).toEqual({
      ok: false,
      error: "auth.invalidCredentials",
    });
  });
});
