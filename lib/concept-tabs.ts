/** One line of a call's record. */
export type RecordRow = {
  main: string;
  /** Shown on the right: an amount, a time, a status. */
  value?: string;
  sub?: string;
  /** Draws the value as a switch that is on. */
  toggle?: boolean;
  /** Which of the concept's three points this line is the proof of (0, 1 or 2). */
  proves?: 0 | 1 | 2;
};

/** One restaurant type on the home page's "Made for the way you run" section. */
export type ConceptTab = {
  id: string;
  /** The tab's label. */
  label: string;
  title: string;
  line: string;
  points: [string, string, string];
  /** Completes "See how it works for …". */
  linkFor: string;
  href: string;
  /** One call at this kind of restaurant, as it ends up on record. */
  record: {
    restaurant: string;
    when: string;
    kind: string;
    rows: RecordRow[];
    outcome: string;
    total?: string;
  };
};

/** Titles, lines and points are the copy doc's. The records are samples that show each point happening. */
export const conceptTabs: ConceptTab[] = [
  {
    id: "pizza",
    label: "Pizza & wings",
    title: "Built for Friday night",
    line: "Sizes, toppings, flavours and deals, taken right the first time.",
    points: [
      "Every modifier from your POS",
      "Mentions the deal of the day",
      "Pickup times from your live prep time",
    ],
    linkFor: "pizza & wings",
    href: "/for/pizza",
    record: {
      restaurant: "Chomp Pizza",
      when: "Fri 6:42 pm",
      kind: "Order · Pickup",
      rows: [
        { main: "1 × Large pepperoni", value: "$19.90", sub: "Extra cheese · Well done", proves: 0 },
        { main: "1 lb honey garlic wings", value: "$13.95" },
        { main: "Offered two larges for $32", value: "Not tonight", proves: 1 },
        { main: "Pickup at 7:05 pm", value: "20 min", sub: "The kitchen's prep time right now", proves: 2 },
      ],
      outcome: "Sent to the kitchen",
      total: "$33.85",
    },
  },
  {
    id: "quick-service",
    label: "Quick service",
    title: "Fast orders, no line on the phone",
    line: "Combos, sides and swaps, read back and sent straight to the kitchen.",
    points: [
      "Offers the combo or the drink",
      "Many calls at once at lunch",
      "One switch pauses phone orders",
    ],
    linkFor: "quick service",
    href: "/for/quick-service",
    record: {
      restaurant: "Stack House",
      when: "Tue 12:14 pm",
      kind: "Order · Pickup",
      rows: [
        { main: "1 × Double cheeseburger", value: "$11.25", sub: "No onions" },
        { main: "Made it a combo", value: "+ $5.50", sub: "Fries · Coke", proves: 0 },
        { main: "On the phones right now", value: "4 calls", proves: 1 },
        { main: "Phone orders", value: "On", toggle: true, proves: 2 },
      ],
      outcome: "Sent to the kitchen",
      total: "$16.75",
    },
  },
  {
    id: "casual-dining",
    label: "Casual dining",
    title: "Tables and takeout on one line",
    line: "Books the table or takes the order, whichever the caller wants.",
    points: [
      "Checks your book live",
      "Notes birthdays, allergies and high chairs",
      "Big parties go to your manager",
    ],
    linkFor: "casual dining",
    href: "/for/casual-dining",
    record: {
      restaurant: "The Corner Table",
      when: "Sat 4:20 pm",
      kind: "Reservation",
      rows: [
        { main: "Tonight at 8:15 pm", value: "6 guests", sub: "6:30 and 8:15 were open", proves: 0 },
        { main: "On the booking", sub: "Birthday · Nut allergy · High chair", proves: 1 },
        { main: "Next caller: a party of 14", value: "To your manager", proves: 2 },
      ],
      outcome: "Table booked",
    },
  },
  {
    id: "fine-dining",
    label: "Fine dining",
    title: "A host on every call",
    line: "A calm, polished voice that books, confirms and remembers the occasion.",
    points: [
      "Offers the nearest open times",
      "Explains the tasting menu, dress code and corkage",
      "Private events go to your team",
    ],
    linkFor: "fine dining",
    href: "/for/fine-dining",
    record: {
      restaurant: "Maison Ember",
      when: "Thu 2:05 pm",
      kind: "Reservation",
      rows: [
        {
          main: "Saturday at 7:45 pm",
          value: "4 guests",
          sub: "7:00 was taken · offered 6:30 or 7:45",
          proves: 0,
        },
        { main: "Asked about", sub: "Tasting menu · Dress code · Corkage", proves: 1 },
        { main: "Occasion", value: "Anniversary" },
        { main: "Next caller: private dining for 20", value: "To your team", proves: 2 },
      ],
      outcome: "Table booked",
    },
  },
  {
    id: "cafes",
    label: "Cafés & bakeries",
    title: "Quick answers between coffee orders",
    line: "Hours, dietary questions and pickup orders, without leaving the bar.",
    points: [
      "Gluten-free, vegan and nut questions from your menu",
      "Pickup orders into your POS",
      "Custom cakes go to staff",
    ],
    linkFor: "cafés & bakeries",
    href: "/for/cafes",
    record: {
      restaurant: "Morning Hours Café",
      when: "Sun 9:10 am",
      kind: "Question · Order",
      rows: [
        {
          main: "“Anything gluten-free?”",
          sub: "Almond loaf · Flourless chocolate cake · Egg bowls",
          proves: 0,
        },
        { main: "1 × Almond loaf, 1 × Oat latte", value: "$11.25", sub: "Pickup in 5 minutes", proves: 1 },
        { main: "A custom cake for Saturday", value: "To staff", proves: 2 },
      ],
      outcome: "Order in the POS",
      total: "$11.25",
    },
  },
  {
    id: "groups",
    label: "Groups & franchises",
    title: "Every location, one standard",
    line: "Each location's menu and hours, the same voice everywhere, one dashboard.",
    points: [
      "Menus, hours and specials per location",
      "Callers routed to the right store",
      "Every location side by side",
    ],
    linkFor: "groups & franchises",
    href: "/for/groups",
    record: {
      restaurant: "Chomp Pizza · 3 locations",
      when: "Fri 9:48 pm",
      kind: "Routed call",
      rows: [
        { main: "Queen Street", value: "Open until 11", sub: "Tonight there: two larges for $32", proves: 0 },
        { main: "Caller was near Queen Street", value: "Routed there", proves: 1 },
        { main: "Calls today", sub: "Queen 64 · King 51 · Dundas 38", proves: 2 },
      ],
      outcome: "Order placed at Queen Street",
    },
  },
];
