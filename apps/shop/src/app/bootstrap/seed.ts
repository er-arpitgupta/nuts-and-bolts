import { hashPassword } from "@nb/commerce/account";
import { demoPromotions, usePromotionsStore } from "@/entities/promotion";
import { newCustomerRecord, useCustomersStore, type Customer } from "@/entities/customer";
import { seedContent } from "./seed-content";
import { seedCheckout } from "./seed-checkout";
import { seedDiscovery } from "./seed-discovery";
import { seedOrders } from "./seed-orders";
import { seedService } from "./seed-service";

/** Password of every demo account (shown on the sign-in page). */
const DEMO_PASSWORD = "Demo1234";

export interface SeedContext {
  now: Date;
  customers: { emma: Customer; liam: Customer; sofia: Customer; operator: Customer };
}

/**
 * Seeding steps after customers and promotions exist. Each slice seeds its own data in its own
 * `seed-<slice>.ts` file and registers it here with one line.
 */
const SEEDERS: Array<(context: SeedContext) => void | Promise<void>> = [
  seedOrders,
  seedContent,
  seedDiscovery,
  seedService,
  seedCheckout,
];

async function seedCustomers(now: Date): Promise<SeedContext["customers"]> {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const created = (fields: Parameters<typeof newCustomerRecord>[0]) =>
    newCustomerRecord({ passwordHash, ...fields }, now);
  const emma = created({
    name: "Emma Wilson",
    email: "emma@example.com",
    phone: "+1 512 555 0142",
    birthDate: "1992-04-18",
    referralCode: "EMMA-7F3K",
    marketing: { email: true, sms: false, push: true },
    createdAt: new Date(now.getTime() - 400 * 86_400_000).toISOString(),
  });
  const addresses = [
    {
      id: "adr_seed_home",
      label: "Home",
      name: "Emma Wilson",
      company: "",
      line1: "1801 S Congress Ave",
      line2: "Apt 4B",
      city: "Austin",
      region: "TX",
      postalCode: "78704",
      country: "US",
      phone: "+1 512 555 0142",
    },
    {
      id: "adr_seed_work",
      label: "Work",
      name: "Emma Wilson",
      company: "Lumen Studio",
      line1: "500 W 2nd St",
      line2: "Floor 19",
      city: "Austin",
      region: "TX",
      postalCode: "78701",
      country: "US",
      phone: "+1 512 555 0199",
    },
  ];
  const customers = {
    emma: { ...emma, addresses, defaultAddressId: "adr_seed_home" },
    liam: created({
      name: "Liam Chen",
      email: "liam@example.com",
      referredBy: "EMMA-7F3K",
      referralCode: "LIAM-Q8RT",
    }),
    sofia: {
      ...created({ name: "Sofia Garcia", email: "sofia@example.com", referralCode: "SOFIA-2WXZ" }),
      passwordHash: null,
      authProvider: "google" as const,
    },
    operator: created({
      name: "Olivia Park",
      email: "operator@nutsandbolts.example",
      isOperator: true,
      referralCode: "OLIVIA-OPS1",
    }),
  };
  useCustomersStore.getState().replaceAll(Object.values(customers));
  return customers;
}

/** Replaces the local "database" with the demo data (customers, promotions, orders, reviews…). */
export async function seedDemoData(now: Date = new Date()): Promise<void> {
  const customers = await seedCustomers(now);
  usePromotionsStore.getState().replaceAll(demoPromotions(now.getTime()));
  for (const seeder of SEEDERS) await seeder({ now, customers });
}
