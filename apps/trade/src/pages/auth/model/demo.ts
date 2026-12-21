/**
 * Demo sign-ins shown on the login page. Pages cannot import from `app/`, so these duplicate the
 * three credentials seeded in src/app/bootstrap/seed.ts (keep them in sync).
 */
export const DEMO_ACCOUNTS = [
  { id: "buyer", email: "neha.sharma@gmail.com", password: "pass1234" },
  { id: "approver", email: "simran.kaur@gmail.com", password: "hello2025" },
  { id: "operator", email: "arpit.gupta1@gmail.com", password: "abcd1234" },
] as const;

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];
