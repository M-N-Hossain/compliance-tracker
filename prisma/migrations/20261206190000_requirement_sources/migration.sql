-- Where a checklist item comes from, and a way to retire one without deleting it.
-- authority: the Danish body that sets the rule. sourceUrl: its official page.
-- retiredAt: set on an old item that still has documents linked to it. It stops being offered
-- to new companies and to the AI matching, but a company that already uses it keeps seeing it.
-- All three are optional, so every existing row stays valid and nothing is changed or removed.
ALTER TABLE "RequirementTemplate" ADD COLUMN "authority" TEXT,
ADD COLUMN "sourceUrl" TEXT,
ADD COLUMN "retiredAt" TIMESTAMP(3);
