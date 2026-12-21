/** Demo accounts seeded at start-up (app/bootstrap/seed.ts); they all share one password. */
export const DEMO_PASSWORD = "Demo1234";

export const DEMO_ACCOUNTS = [
  { id: "emma", name: "Emma Wilson", email: "emma@example.com" },
  { id: "liam", name: "Liam Chen", email: "liam@example.com" },
  { id: "operator", name: "Olivia Park", email: "operator@nutsandbolts.example" },
] as const;

export type DemoAccount = (typeof DEMO_ACCOUNTS)[number];
