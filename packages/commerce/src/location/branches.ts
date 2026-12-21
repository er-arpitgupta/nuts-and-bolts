/**
 * Branches (pick-up locations). Stock per branch is derived deterministically from the product's
 * total stock, so every screen shows the same numbers.
 */

export interface Branch {
  id: string;
  name: string;
  line1: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  phone: string;
  lat: number;
  lng: number;
  /** Opening hours per weekday (0 = Sunday), "HH:MM-HH:MM" or null when closed. */
  hours: Array<string | null>;
}

const WEEKDAYS = "07:00-17:00";

export const BRANCHES: Branch[] = [
  {
    id: "790100",
    name: "Anchorage",
    line1: "12101 Industry Way, Bldg. C-1",
    city: "Anchorage",
    region: "AK",
    postalCode: "99515",
    country: "US",
    phone: "+1 907-555-0101",
    lat: 61.2166,
    lng: -149.8996,
    hours: [null, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, "08:00-12:00"],
  },
  {
    id: "250300",
    name: "Newfoundland",
    line1: "22 Beclin Road",
    city: "Mount Pearl",
    region: "NL",
    postalCode: "A1N 5B8",
    country: "CA",
    phone: "+1 709-555-0102",
    lat: 47.5149,
    lng: -52.81,
    hours: [null, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, null],
  },
  {
    id: "210000",
    name: "Edmonton",
    line1: "15316 111th Ave.",
    city: "Edmonton",
    region: "AB",
    postalCode: "T5M 4C8",
    country: "CA",
    phone: "+1 780-555-0103",
    lat: 53.5461,
    lng: -113.4912,
    hours: [null, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, "08:00-12:00"],
  },
  {
    id: "260200",
    name: "Halifax",
    line1: "120 Troop Ave. Unit 700",
    city: "Dartmouth",
    region: "NS",
    postalCode: "B3B 1Z1",
    country: "CA",
    phone: "+1 902-555-0104",
    lat: 44.6666,
    lng: -63.5666,
    hours: [null, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, null],
  },
  {
    id: "240300",
    name: "Saint John",
    line1: "120 McDonald St",
    city: "Saint John",
    region: "NB",
    postalCode: "E2J 1M5",
    country: "CA",
    phone: "+1 506-555-0105",
    lat: 45.2728,
    lng: -66.063,
    hours: [null, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, null],
  },
  {
    id: "290900",
    name: "Québec City",
    line1: "850 Boul Pierre-Bertrand",
    city: "Québec",
    region: "QC",
    postalCode: "G1M 3K8",
    country: "CA",
    phone: "+1 418-555-0106",
    lat: 46.8142,
    lng: -71.2074,
    hours: [null, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, "08:00-12:00"],
  },
  {
    id: "210100",
    name: "Calgary",
    line1: "10905 48 St SE Bay 155/157",
    city: "Calgary",
    region: "AB",
    postalCode: "T2C 1G8",
    country: "CA",
    phone: "+1 403-555-0107",
    lat: 51.0464,
    lng: -114.058,
    hours: [null, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, "08:00-12:00"],
  },
  {
    id: "220900",
    name: "Vancouver",
    line1: "3264 Beta Avenue",
    city: "Burnaby",
    region: "BC",
    postalCode: "V5G 4K4",
    country: "CA",
    phone: "+1 604-555-0108",
    lat: 49.2432,
    lng: -122.9742,
    hours: [null, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, WEEKDAYS, "08:00-12:00"],
  },
];

export const findBranch = (id: string | null | undefined) =>
  BRANCHES.find((branch) => branch.id === id) ?? null;

export const formatBranchAddress = (branch: Branch) =>
  `${branch.line1}, ${branch.city}, ${branch.region} ${branch.postalCode}`;

export function searchBranches(query: string, branches: Branch[] = BRANCHES): Branch[] {
  const term = String(query ?? "")
    .trim()
    .toLowerCase();
  if (!term) return branches;
  return branches.filter((branch) =>
    [branch.name, branch.city, branch.region, branch.postalCode].some((value) =>
      value.toLowerCase().includes(term)
    )
  );
}

/** Whether the branch is open at `now` (branch-local time is approximated by the user's clock). */
export function isOpenNow(branch: Branch, now: Date = new Date()): boolean {
  const hours = branch.hours[now.getDay()];
  if (!hours) return false;
  const [open, close] = hours.split("-");
  const minutes = now.getHours() * 60 + now.getMinutes();
  const toMinutes = (value = "00:00") => {
    const [h = 0, m = 0] = value.split(":").map(Number);
    return h * 60 + m;
  };
  return minutes >= toMinutes(open) && minutes < toMinutes(close);
}

/** Deterministic share of a product's stock held at a branch. */
export function stockAtBranch(productId: number, totalStock: number, branchId: string): number {
  if (totalStock <= 0) return 0;
  const seed = [...branchId].reduce((sum, char) => sum + char.charCodeAt(0), productId * 31);
  const share = (seed % 7) / 10;
  return Math.floor(totalStock * share);
}
