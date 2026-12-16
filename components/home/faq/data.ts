export type Faq = { key: string; question: string; answer: string };

/** The six a restaurant owner asks first. The full list lives on `/faq`. */
export const faqs: Faq[] = [
  {
    key: "ai",
    question: "Will callers know it's AI?",
    answer:
      "It sounds natural, and most callers just order or book their table. If someone asks, it never pretends to be a person.",
  },
  {
    key: "handoff",
    question: "What if it can't handle a call?",
    answer:
      "It tells the caller it's connecting them and transfers to your staff. The reason shows on your dashboard.",
  },
  {
    key: "number",
    question: "Do I keep my phone number?",
    answer: "Yes. Your number forwards to Asterra. Nothing changes for your customers.",
  },
  {
    key: "pos",
    question: "Does it work with my POS?",
    answer: "It connects to the POS you already run. Tell us which one and we'll confirm before you commit.",
  },
  {
    key: "cards",
    question: "Does it take card payments?",
    answer: "No. It never asks for card numbers. Customers pay at pickup.",
  },
  {
    key: "live",
    question: "How long until it's live?",
    answer: "About two weeks from yes, including in-person testing.",
  },
];
