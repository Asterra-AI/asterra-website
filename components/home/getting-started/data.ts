/**
 * What it plugs into, said so that no restaurant reads itself out: the POS
 * is "your POS", never one brand by name.
 */
export const fits = ["Connects to your POS", "Keeps your existing number", "Your menu, pulled from your POS"];

export type Step = { key: string; when: string; title: string; line: string };

/** From yes to live, in order. `when` is where the step falls in the two weeks. */
export const steps: Step[] = [
  { key: "demo", when: "48 hours", title: "Hear your demo", line: "Built on your menu, ready in 48 hours." },
  { key: "setup", when: "Week 1", title: "We set it up", line: "Your POS, greeting, rules and limits." },
  {
    key: "test",
    when: "Week 2",
    title: "We test it with you",
    line: "In person, with real orders printing in your kitchen.",
  },
  {
    key: "live",
    when: "Then",
    title: "Two weeks free",
    line: "Live on your real line, then one flat monthly price.",
  },
];
