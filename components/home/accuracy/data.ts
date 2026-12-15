export type CheckKey = "prices" | "totals" | "readback" | "limits";
export type Check = { key: CheckKey; title: string; line: string };

/** What an order passes between the caller's words and the kitchen, in that order. */
export const checks: Check[] = [
  { key: "prices", title: "Prices from your POS", line: "If it's not on your menu, it's not for sale." },
  {
    key: "totals",
    title: "Totals in code",
    line: "Our system does the math. The AI never guesses a price.",
  },
  {
    key: "readback",
    title: "Every order read back",
    line: "The caller confirms before it reaches the kitchen.",
  },
  {
    key: "limits",
    title: "Limits you set",
    line: "Big orders, big parties or anything you choose goes to staff.",
  },
];

/**
 * The order the pictures follow. Illustration only, and the same one the
 * dashboard above lists under Recent calls: Sofia Marin, $42.80. The sums
 * are real: the items add up to $37.88, and 13% HST on that gives the total.
 */
export const order = {
  items: [
    { name: "Large pepperoni", price: 21.99 },
    { name: "Caesar salad", price: 8.9 },
    { name: "Garlic bread", price: 6.99 },
  ],
  tax: { label: "HST", value: 4.92 },
  total: 42.8,
};

export const money = (value: number) => `$${value.toFixed(2)}`;
