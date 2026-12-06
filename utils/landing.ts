import { formatDate, startOfDayUtc } from "@/utils/date";
import { getStatus, type ComplianceStatus } from "@/utils/status";

// Fixed text, so the public page needs no database. A test compares it with prisma/requirementData.ts.
export const BUSINESS_TYPES = [
  {
    category: "food_beverage",
    name: "Food and beverage",
    who: "For businesses that make or serve food and drink.",
    items: [
      "Food business registration or authorisation",
      "Written own-check programme and risk analysis (egenkontrol)",
      "Allergen information for customers",
    ],
  },
  {
    category: "physical_product",
    name: "Physical products",
    who: "For businesses that make or sell goods.",
    items: [
      "EU declaration of conformity (CE marking)",
      "Technical documentation for CE-marked products",
      "Packaging producer responsibility registration",
    ],
  },
  {
    category: "digital_service",
    name: "Digital services",
    who: "For businesses that offer software or online services.",
    items: [
      "Record of processing activities (GDPR Article 30)",
      "Data processor agreements",
      "Cookie consent set-up and records",
      "Accessibility documentation for e-commerce services",
    ],
  },
  {
    category: "data_collecting_service",
    name: "Data collecting services",
    who: "For businesses whose service collects personal data.",
    items: [
      "Record of processing activities (GDPR Article 30)",
      "Data processor agreements",
      "Data protection impact assessment (DPIA), where required",
      "Personal data breach procedure (report within 72 hours)",
      "Cookie consent set-up and records",
    ],
  },
  {
    category: "installation_trade",
    name: "Installation trades",
    who: "For electricians, plumbers and gas installers.",
    items: [
      "Company authorisation for electrical, plumbing, sewage or gas work",
      "Approved quality management system (KLS)",
      "Approved technically responsible person",
    ],
  },
];

export type ExampleRow = {
  name: string;
  expiryDate: Date | null;
  status: ComplianceStatus;
  detail: string;
  badge: string;
};

// Days from today, not calendar dates, so the example never goes stale. null = no document.
const EXAMPLES = [
  { name: "Health & hygiene inspection certificate", offset: -32 },
  { name: "Food labeling compliance", offset: null },
  { name: "Food safety certification (HACCP)", offset: 22 },
  { name: "Fire safety inspection", offset: 283 },
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function exampleRows(now: Date): ExampleRow[] {
  const today = startOfDayUtc(now).getTime();

  return EXAMPLES.map(({ name, offset }) => {
    const expiryDate = offset === null ? null : new Date(today + offset * MS_PER_DAY);
    const { status, daysLeft } = getStatus(expiryDate !== null, expiryDate, now);

    let detail = "No document yet";
    if (expiryDate) {
      detail = `${status === "EXPIRED" ? "Expired" : "Expires"} ${formatDate(expiryDate)}`;
    }

    const badge = {
      EXPIRED: "Expired",
      MISSING: "Missing",
      EXPIRING_SOON: `${daysLeft} days left`,
      COVERED: "Covered",
    }[status];

    return { name, expiryDate, status, detail, badge };
  });
}

// The header links, in page order. Each id is on a section of the landing page.
// get-started has an id too, but no link: the Log in button already leads there.
export const NAV_SECTIONS = [
  { id: "stages", label: "Stages" },
  { id: "why-it-matters", label: "Why it matters" },
  { id: "who-its-for", label: "Who it's for" },
  { id: "how-it-works", label: "How it works" },
  { id: "ai-control", label: "AI" },
] as const;

// True for the one kind of click a section link may take over: a plain left click.
// Anything else is the browser's own business. Ctrl or Cmd click opens a new tab, Shift opens a
// new window, Alt downloads, and a middle click opens a new tab too. Taking those over would break
// what people expect from a link.
export function isPlainLeftClick(click: {
  button: number;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
}): boolean {
  return (
    click.button === 0 &&
    !click.ctrlKey &&
    !click.metaKey &&
    !click.shiftKey &&
    !click.altKey &&
    !click.defaultPrevented
  );
}
