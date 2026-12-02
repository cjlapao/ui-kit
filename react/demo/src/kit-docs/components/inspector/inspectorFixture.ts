/** One fixture for every Inspector demo, so the list, the dock and the
 * playground's printed snippet all describe the same orders. */
export interface Order {
  id: string;
  customer: string;
  status: "Paid" | "Pending" | "Refunded";
  total: string;
  placed: string;
  carrier: string;
  tracking: string;
  items: { name: string; qty: number; price: string }[];
}

export const ORDERS: Order[] = [
  {
    id: "1042",
    customer: "Ada Lovelace",
    status: "Paid",
    total: "€ 289.00",
    placed: "2026-11-28",
    carrier: "Fastway",
    tracking: "FY-8841-2039",
    items: [
      { name: "Analytical engine model kit", qty: 1, price: "€ 249.00" },
      { name: "Brass gears (set of 12)", qty: 2, price: "€ 20.00" },
      { name: "Assembly notes", qty: 1, price: "€ 0.00" },
    ],
  },
  {
    id: "1043",
    customer: "Grace Hopper",
    status: "Pending",
    total: "€ 1_240.00",
    placed: "2026-11-29",
    carrier: "—",
    tracking: "—",
    items: [
      { name: "COBOL compiler poster set", qty: 4, price: "€ 110.00" },
      { name: "Nanoseconds rope", qty: 1, price: "€ 800.00" },
    ],
  },
  {
    id: "1044",
    customer: "Alan Turing",
    status: "Refunded",
    total: "€ 59.90",
    placed: "2026-11-30",
    carrier: "PostNL",
    tracking: "PN-1102-8834",
    items: [{ name: "Enigma key wheel replica", qty: 1, price: "€ 59.90" }],
  },
  {
    id: "1045",
    customer: "Katherine Johnson",
    status: "Paid",
    total: "€ 412.50",
    placed: "2026-12-01",
    carrier: "Fastway",
    tracking: "FY-2210-7741",
    items: [
      { name: "Orbital mechanics slide rule", qty: 1, price: "€ 320.00" },
      { name: "Flight log notebook", qty: 3, price: "€ 30.83" },
    ],
  },
];

export const STATUS_TONE: Record<Order["status"], string> = {
  Paid: "text-emerald-600 dark:text-emerald-400",
  Pending: "text-amber-600 dark:text-amber-400",
  Refunded: "text-neutral-500 dark:text-neutral-400",
};
