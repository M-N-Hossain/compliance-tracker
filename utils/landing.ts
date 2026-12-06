import { formatDate, startOfDayUtc } from "@/utils/date";
import { getStatus, type ComplianceStatus } from "@/utils/status";

// Fixed text, so the public page needs no database. A test compares the names with the seed.
export const BUSINESS_TYPES = [
  {
    category: "food_beverage",
    name: "Food and beverage",
    who: "For businesses that make or serve food and drink.",
    items: [
      "Food safety certification (HACCP)",
      "Food labeling compliance",
      "Health & hygiene inspection certificate",
    ],
  },
  {
    category: "physical_product",
    name: "Physical products",
    who: "For businesses that make or sell goods.",
    items: [
      "CE marking declaration",
      "EU product safety compliance certificate",
      "Packaging & packaging waste compliance",
      "REACH chemical compliance documentation",
    ],
  },
  {
    category: "digital_service",
    name: "Digital services",
    who: "For businesses that offer software or online services.",
    items: [
      "GDPR data processing policy",
      "Terms of service & privacy policy",
      "Accessibility compliance statement",
    ],
  },
  {
    category: "data_collecting_service",
    name: "Data collecting services",
    who: "For businesses whose service collects personal data.",
    items: [
      "GDPR data processing policy",
      "Data Protection Impact Assessment (DPIA)",
      "Data breach response plan",
      "Cookie consent compliance",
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
