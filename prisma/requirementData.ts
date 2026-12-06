// The checklist for Danish businesses. Every row names the authority behind the rule and links
// its official page, so a user can check the rule themselves. The URLs were opened and answered
// on 2026-12-06. Descriptions of the rules were read from those pages, not from memory.
// A test reads this file as text, so keep "category" and "name" next to each other.
//
// renewalPeriod is only displayed ("Renewal: ..."), so it says what the rule says.

export type RequirementRow = {
  category: string;
  name: string;
  renewalPeriod: string;
  authority: string;
  sourceUrl: string;
};

export const REQUIREMENTS: RequirementRow[] = [
  // general: shown to every company. Names say when a row only applies in some cases.
  {
    category: "general",
    name: "Company registration in the CVR register",
    renewalPeriod: "one-time",
    authority: "Danish Business Authority (Erhvervsstyrelsen)",
    sourceUrl:
      "https://businessindenmark.virk.dk/guidance/services-contact-point/Establish-a-business-in-Denmark/",
  },
  {
    category: "general",
    name: "VAT registration (if your sales exceed DKK 50,000 in 12 months)",
    renewalPeriod: "register at least 8 days before you start",
    authority: "Danish Tax Agency (Skattestyrelsen)",
    sourceUrl: "https://skat.dk/en-us/businesses/vat/vat-what-to-do/how-to-register-your-business",
  },
  {
    category: "general",
    name: "Bookkeeping system and accounting records",
    renewalPeriod: "keep the records for 5 years",
    authority: "Danish Business Authority (Erhvervsstyrelsen)",
    sourceUrl: "https://erhvervsstyrelsen.dk/vejledning-bogfoeringsloven",
  },
  {
    category: "general",
    name: "Annual report (for ApS and A/S companies)",
    renewalPeriod: "yearly, within 6 months of the financial year end",
    authority: "Danish Business Authority (Erhvervsstyrelsen)",
    sourceUrl: "https://erhvervsstyrelsen.dk/vejledning-aarsrapporter",
  },
  {
    category: "general",
    name: "Employer registration and payroll reporting (if you have employees)",
    renewalPeriod: "register before your first employee starts",
    authority: "Danish Tax Agency (Skattestyrelsen)",
    sourceUrl: "https://skat.dk/en-us/businesses/employees-and-pay/hiring-your-first-employee",
  },
  {
    category: "general",
    name: "Workers' compensation insurance (if you have employees)",
    renewalPeriod: "yearly",
    authority: "Labour Market Insurance (AES)",
    sourceUrl:
      "https://businessindenmark.virk.dk/guidance/aes-labour-market-insurance/aes-accidents-at-work/",
  },
  {
    category: "general",
    name: "Workplace risk assessment, APV (if you have employees)",
    renewalPeriod: "when work changes, and at least every 3 years",
    authority: "Danish Working Environment Authority (Arbejdstilsynet)",
    sourceUrl: "https://at.dk/en/regulations/guidelines/risk-assessment-apv/",
  },

  // food_beverage
  {
    category: "food_beverage",
    name: "Food business registration or authorisation",
    renewalPeriod: "one-time",
    authority: "Danish Veterinary and Food Administration (Fødevarestyrelsen)",
    sourceUrl:
      "https://www.foedevarestyrelsen.dk/lovstof/vejledninger/autorisationsvejledningen/2-autorisation-og-registrering",
  },
  {
    category: "food_beverage",
    name: "Written own-check programme and risk analysis (egenkontrol)",
    renewalPeriod: "keep up to date",
    authority: "Danish Veterinary and Food Administration (Fødevarestyrelsen)",
    sourceUrl:
      "https://www.foedevarestyrelsen.dk/kost-og-foedevarer/start-og-drift-af-foedevarevirksomhed/egenkontrol-og-risikoanalyse/skriftlig-egenkontrol",
  },
  {
    category: "food_beverage",
    name: "Allergen information for customers",
    renewalPeriod: "keep up to date",
    authority: "Danish Veterinary and Food Administration (Fødevarestyrelsen)",
    sourceUrl:
      "https://www.foedevarestyrelsen.dk/kost-og-foedevarer/maerkning-og-markedsfoering-af-foedevarer/generelle-maerkningskrav/oplysning-om-allergener",
  },

  // digital_service
  {
    category: "digital_service",
    name: "Record of processing activities (GDPR Article 30)",
    renewalPeriod: "keep up to date",
    authority: "Danish Data Protection Agency (Datatilsynet)",
    sourceUrl:
      "https://www.datatilsynet.dk/english/fundamental-concepts/what-are-your-obligations/obligations-of-the-controller",
  },
  {
    category: "digital_service",
    name: "Data processor agreements",
    renewalPeriod: "keep up to date",
    authority: "Danish Data Protection Agency (Datatilsynet)",
    sourceUrl:
      "https://www.datatilsynet.dk/english/fundamental-concepts/what-are-your-obligations/obligations-of-the-controller",
  },
  {
    category: "digital_service",
    name: "Cookie consent set-up and records",
    renewalPeriod: "keep up to date",
    authority: "Danish Data Protection Agency (Datatilsynet)",
    sourceUrl: "https://www.datatilsynet.dk/regler-og-vejledning/cookies-og-lignende-teknologier",
  },
  {
    category: "digital_service",
    name: "Accessibility documentation for e-commerce services",
    renewalPeriod: "keep up to date",
    authority: "Danish Business Authority (Erhvervsstyrelsen)",
    sourceUrl:
      "https://erhvervsstyrelsen.dk/vejledning-tilgaengelighedskrav-til-produkter-og-tjenester",
  },

  // data_collecting_service
  {
    category: "data_collecting_service",
    name: "Record of processing activities (GDPR Article 30)",
    renewalPeriod: "keep up to date",
    authority: "Danish Data Protection Agency (Datatilsynet)",
    sourceUrl:
      "https://www.datatilsynet.dk/english/fundamental-concepts/what-are-your-obligations/obligations-of-the-controller",
  },
  {
    category: "data_collecting_service",
    name: "Data processor agreements",
    renewalPeriod: "keep up to date",
    authority: "Danish Data Protection Agency (Datatilsynet)",
    sourceUrl:
      "https://www.datatilsynet.dk/english/fundamental-concepts/what-are-your-obligations/obligations-of-the-controller",
  },
  {
    category: "data_collecting_service",
    name: "Data protection impact assessment (DPIA), where required",
    renewalPeriod: "before the processing starts",
    authority: "Danish Data Protection Agency (Datatilsynet)",
    sourceUrl:
      "https://www.datatilsynet.dk/regler-og-vejledning/behandlingssikkerhed/konsekvensanalyse",
  },
  {
    category: "data_collecting_service",
    name: "Personal data breach procedure (report within 72 hours)",
    renewalPeriod: "keep up to date",
    authority: "Danish Data Protection Agency (Datatilsynet)",
    sourceUrl:
      "https://www.datatilsynet.dk/english/fundamental-concepts/what-are-your-obligations/obligations-of-the-controller",
  },
  {
    category: "data_collecting_service",
    name: "Cookie consent set-up and records",
    renewalPeriod: "keep up to date",
    authority: "Danish Data Protection Agency (Datatilsynet)",
    sourceUrl: "https://www.datatilsynet.dk/regler-og-vejledning/cookies-og-lignende-teknologier",
  },

  // physical_product
  {
    category: "physical_product",
    name: "EU declaration of conformity (CE marking)",
    renewalPeriod: "when the product changes",
    authority: "Danish Safety Technology Authority (Sikkerhedsstyrelsen)",
    sourceUrl:
      "https://www.sik.dk/erhverv/produkter/generel-produktsikkerhed/vejledninger/overensstemmelseserklaering",
  },
  {
    category: "physical_product",
    name: "Technical documentation for CE-marked products",
    renewalPeriod: "when the product changes",
    authority: "Danish Safety Technology Authority (Sikkerhedsstyrelsen)",
    sourceUrl:
      "https://www.sik.dk/sites/default/files/2020-12/formelle_krav_til_produkter_engelsk.pdf",
  },
  {
    category: "physical_product",
    name: "Packaging producer responsibility registration",
    renewalPeriod: "register before you start, then report yearly",
    authority: "Danish Environmental Protection Agency (Miljøstyrelsen)",
    sourceUrl:
      "https://businessindenmark.virk.dk/authorities/stat/DPA/self-service/The_Danish_producer_register/",
  },

  // installation_trade
  {
    category: "installation_trade",
    name: "Company authorisation for electrical, plumbing, sewage or gas work",
    renewalPeriod: "one-time",
    authority: "Danish Safety Technology Authority (Sikkerhedsstyrelsen)",
    sourceUrl:
      "https://www.sik.dk/erhverv/ansoeg-og-registrer/vejledninger/el-gas-vvs-kloak-og-asbestautorisationer/faa-virksomhedsautorisation-el-vvs-kloak-gas-eller-nedrivning-asbest",
  },
  {
    category: "installation_trade",
    name: "Approved quality management system (KLS)",
    renewalPeriod: "final approval within 1 year of authorisation",
    authority: "Danish Safety Technology Authority (Sikkerhedsstyrelsen)",
    sourceUrl:
      "https://www.sik.dk/en/business/legislation/authorisation/executive-order-quality-management-systems",
  },
  {
    category: "installation_trade",
    name: "Approved technically responsible person",
    renewalPeriod: "one-time",
    authority: "Danish Safety Technology Authority (Sikkerhedsstyrelsen)",
    sourceUrl:
      "https://businessindenmark.virk.dk/authorities/stat/SIK/self-service/Application_for_working_as_a_Technical_responsible_person_establishment/",
  },
];

// The 14 dummy rows the project started with. They are removed, or retired if documents use them.
export const LEGACY_REQUIREMENTS: { category: string; name: string }[] = [
  { category: "physical_product", name: "CE marking declaration" },
  { category: "physical_product", name: "EU product safety compliance certificate" },
  { category: "physical_product", name: "Packaging & packaging waste compliance" },
  { category: "physical_product", name: "REACH chemical compliance documentation" },
  { category: "food_beverage", name: "Food safety certification (HACCP)" },
  { category: "food_beverage", name: "Food labeling compliance" },
  { category: "food_beverage", name: "Health & hygiene inspection certificate" },
  { category: "digital_service", name: "GDPR data processing policy" },
  { category: "digital_service", name: "Terms of service & privacy policy" },
  { category: "digital_service", name: "Accessibility compliance statement" },
  { category: "data_collecting_service", name: "GDPR data processing policy" },
  { category: "data_collecting_service", name: "Data Protection Impact Assessment (DPIA)" },
  { category: "data_collecting_service", name: "Data breach response plan" },
  { category: "data_collecting_service", name: "Cookie consent compliance" },
];
