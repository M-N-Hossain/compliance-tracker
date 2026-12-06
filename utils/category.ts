// Templates with this category apply to every company, whatever its own category.
export const GENERAL_CATEGORY = "general";

// The categories a company's checklist is built from:
// its own category plus the universal one.
// Every checklist query uses this.
export function checklistCategories(category: string): string[] {
  return [category, GENERAL_CATEGORY];
}

// Turns "FOOD_SERVICE" into "FOOD SERVICE" for display.
export function formatCategory(category: string): string {
  return category.replace(/_/g, " ");
}

// The checklist items a company may see: its own category plus the universal one.
// An item that was retired (replaced by a newer one) is hidden, unless the company already has a
// document on it. Hiding that one would make a confirmed document disappear from the checklist.
export function visibleTemplates(category: string, companyId: number) {
  return {
    category: { in: checklistCategories(category) },
    OR: [{ retiredAt: null }, { documents: { some: { companyId } } }],
  };
}
