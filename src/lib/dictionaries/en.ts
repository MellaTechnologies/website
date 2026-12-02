import { caseStudies, site, solutions, stats } from "@/lib/site";

export type CaseStudy = {
  slug: string;
  client: string;
  industry: string;
  challenge: string;
  /** Each item is "Lead — detail"; the lead renders bold. */
  challengePoints: readonly string[];
  solution: string;
  solutionPoints: readonly string[];
  result: string;
  metric: string;
  image?: string;
};

const en = {
  lang: "en",
  brand: site.name as string,
  ogLocale: "en_US",
  meta: {
    title: site.title as string,
    description: site.description as string,
    about: {
      title: "About us",
      description:
        "Mella Technologies is a customer-first software company in Ethiopia. We sit with you, learn how your business runs, and replace manual steps with simple digital systems — training and support included.",
    },
    services: {
      title: "Services",
      description:
        "What Mella Technologies digitizes: stock and inventory, sales and point of sale, customer records, bookings, staff and payroll, reports, forms, Excel-to-app, websites and custom apps — with training and support.",
    },
    contact: {
      title: "Contact",
      description:
        "Get in touch with Mella Technologies. Call or email us, or book a free on-site consultation to see what going digital would look like for your business.",
    },
    portfolio: {
      title: "Portfolio",
      description:
        "Selected work from Mella Technologies — how we replaced manual processes with simple digital systems across retail, healthcare, logistics, hospitality, education and services.",
    },
  },
  nav: {
    about: "About",
    services: "Services",
    portfolio: "Portfolio",
    contact: "Contact",
    homeAria: "Mella Technologies — home",
    main: "Main",
    mobile: "Mobile",
    footer: "Footer",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    /** The language switch shows the *other* language's name. */
    switchLabel: "አማርኛ",
    switchAria: "View this page in Amharic",
  },
  appointment: "Make an appointment",
  appointmentSubject: "Appointment request",
  stats: stats as readonly { value: string; label: string }[],
  solutions: solutions as readonly { slug: string; name: string; body: string }[],
  caseStudies: caseStudies as readonly CaseStudy[],
  /** Mella's core services. Name shows at rest; the line reveals on hover. */
  coreServices: [
    {
      name: "Software Development",
      body: "Custom systems built around how your business actually works — not off-the-shelf software you bend to fit.",
    },
    {
      name: "Implementation",
      body: "We set it up, move your existing records in, and get it running inside your real workflow.",
    },
    {
      name: "Maintenance",
      body: "We keep it running smoothly, fix issues quickly, and adapt the system as your needs change.",
    },
    {
      name: "Training",
      body: "Hands-on sessions until your team is confident — so nobody slips back to the notebook.",
    },
    {
      name: "Technical Support",
      body: "A local team you can call or visit whenever something needs attention.",
    },
  ] as readonly { name: string; body: string }[],
  home: {
    heroTitle: "Let's optimize your workflow",
    heroLead:
      "We turn paper records, notebooks and spreadsheets into simple digital systems — so you spend more time on your customers.",
    seeWhat: "See what we digitize",
    pillarsEyebrow: "How we work",
    pillarsTitle: "Anything done by hand can be done better digitally",
    pillars: [
      { title: "Digitize", body: "We replace the stock book, receipt pad and shared Excel file with simple tools built around how you work." },
      { title: "Train", body: "We train your staff hands-on until they're confident — so nobody slips back to the notebook." },
      { title: "Support", body: "A local team you can call or meet. We check in, fix issues fast, and grow the system with you." },
    ] as readonly { title: string; body: string }[],
  },
  why: {
    eyebrow: "Why Mella",
    title: "A partner that stays after launch",
    body: "We start by listening to how you and your customers work, and design around that — digitizing one process first or everything at once, whatever fits you. We grow with you, and because pricing is set by the size of your business, small businesses pay small-business prices.",
  },
  cta: {
    title: "Ready to go from manual to digital?",
    body: "Book a free consultation at your office or ours. We'll look at your paperwork and show you what going digital would look like — no obligation.",
    contact: "Contact us",
  },
  footer: {
    blurb:
      "A customer-first software company turning paper records, notebooks and spreadsheets into simple digital systems.",
    pages: "Pages",
    getInTouch: "Get in touch",
    rights: "All rights reserved.",
    tagline: "Customer first · Manual to digital",
  },
  about: {
    eyebrow: "About us",
    title: "A customer-first software company",
    lead: "We believe anything done by hand can be done better digitally. So we start with your customers and your day-to-day work, and build around that.",
    missionTitle: "Our mission",
    mission: [
      `${site.name} replaces the manual steps that slow businesses down — the stock book, the receipt pad, the Excel file passed around — with tools that are faster, safer and easy for your team to use.`,
      "We sit with you first. We learn how your business really runs, then digitize one process at a time or everything at once — whatever fits you. And we stay after launch, because a tool nobody uses helps no one.",
    ],
    whoTitle: "Who we are",
    who: [
      `${site.name} was founded by three university graduates — Yohana, Rediet and Haymanot — around one belief: that the everyday work businesses still do by hand can be done better digitally.`,
      `Before ${site.name}, we worked with multiple local and international companies in freelancing, contractual or long term engagements, learning how real businesses run and what actually helps them.`,
      "That experience shapes how we work today. We listen first, build around the way your team already works, and keep things simple enough that people actually use them.",
      "And we keep looking ahead — at new tools and better ways of working — so the systems we build stay useful long after launch.",
    ],
    ctaTitle: "Let's talk about your business",
  },
  services: {
    eyebrow: "Services",
    title: "From paper and spreadsheets to simple systems",
    lead: "Pick the processes that slow you down. We connect them as you grow. If it's done by hand today, we can digitize it.",
    sectionEyebrow: "Our services",
    sectionTitle: "Our core services",
    notListed: "Not on the list? If it is done by hand today, we can digitize it.",
    tellUs: "Tell us about it",
  },
  work: {
    eyebrow: "Selected work",
    title: "Results you can measure",
    prev: "Previous project",
    next: "Next project",
    client: "Client",
    expertise: "Expertise",
    view: "View",
    viewAll: "View full portfolio",
  },
  contact: {
    eyebrow: "Contact",
    title: "Let's talk about your business",
    lead: "Call or email us with a question, or book a free consultation at your office or ours. We'll look at your paperwork and show you what going digital would look like — no obligation.",
    callTitle: "Call us",
    callBody: "We're happy to answer questions.",
    emailTitle: "Email us",
    emailBody: "Tell us what you'd like to digitize.",
    visitTitle: "Book a visit",
    visitBody: "A free on-site consultation.",
  },
  portfolio: {
    eyebrow: "Portfolio",
    title: "Manual to digital, measured in results",
    lead: "A selection of the processes we've digitized for businesses like yours. Each started with one notebook, spreadsheet or paper form.",
    disclaimer: "Case studies shown are illustrative examples.",
    ctaTitle: "Your business could be next",
    viewProject: "View project",
  },
  caseStudy: {
    metaTitle: (client: string) => `${client} — Case study`,
    fallbackTitle: "Case study",
    allWork: "All work",
    challenge: "The challenge",
    solution: "The solution",
    features: "Solution features",
    moreWork: "More work",
    ctaTitle: "Want a solution like this one?",
    // Two-paragraph summary built from the project facts, so every case reads at a consistent length.
    intro: (c: CaseStudy) =>
      `Like many businesses in ${c.industry.toLowerCase()}, ${c.client} still ran the day on paper. ${c.challenge} As the business grew, keeping up this way only got harder — and the small mistakes added up. They needed one simple digital system the whole team could use day to day, with nothing new to manage.`,
    approach: (c: CaseStudy) =>
      `We worked side by side with ${c.client}, learning how the team already worked before building anything. ${c.solution} ${c.result}`,
  },
};

export type Dictionary = typeof en;
export default en;
