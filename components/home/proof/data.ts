export type Stat = {
  key: "revenue" | "answered" | "pickup" | "accuracy";
  /** A sign set in front of the figure, and how to say it aloud. */
  sign?: { mark: string; spoken: string };
  value: number;
  decimals: number;
  unit: "%" | "sec";
  label: string;
  note?: string;
};

/**
 * In the order an owner cares: what it earns first, how it answers in the
 * middle, and the figure that earns trust last.
 */
export const stats: Stat[] = [
  {
    key: "revenue",
    // Not yet measured on our own calls: the sign marks it as an estimate.
    sign: { mark: "~", spoken: "About " },
    value: 22,
    decimals: 0,
    unit: "%",
    label: "more phone-order revenue",
  },
  { key: "answered", value: 99.96, decimals: 2, unit: "%", label: "of calls answered" },
  {
    key: "pickup",
    value: 0.8,
    decimals: 1,
    unit: "sec",
    label: "to pick up",
    note: "Most callers hang up after 5 or 6 rings.",
  },
  {
    key: "accuracy",
    value: 99.5,
    decimals: 1,
    unit: "%",
    label: "order accuracy",
    note: "The industry benchmark is 95–98%.",
  },
];
