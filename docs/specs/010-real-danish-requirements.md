# 010: Real Danish requirements instead of dummy data

**Status:** tested

**Type:** slice

**Depends on:** none. Built on the same branch as 009 at the developer's request (an exception for this task).

## Problem

The checklist was 14 dummy rows. They are replaced with requirements from official Danish
sources. Scope is Denmark only. No API maps a business type to its required documents, so the list is
curated by hand from the authorities' own pages and every row links its source.

## Acceptance criteria

1. Given the seed has run, when the table is read, then it holds the rows of `prisma/requirementData.ts`:
   25 rows in 6 categories (the universal one, food, digital service, data collecting service,
   physical product, installation trade), each with an authority and an https source link.
2. Given an old dummy row that no document uses, when the seed runs, then it is deleted.
3. Given an old dummy row that a document uses, when the seed runs, then it is kept and retired, and
   the document still points at it.
4. Given the seed runs twice, when the second run ends, then nothing changed.
5. Given a retired row, when a company without a document on it opens its checklist, then it is not
   shown. A company with a document on it still sees it.
6. Given a retired row, when the AI matches a file, a document is confirmed, or a category is offered
   for classification, then the retired row is not used (except the one a document already has).
7. Given the dashboard, when an item has a source, then its authority is shown as a link to the page.
8. Given the landing page, when "Who it helps" is read, then it lists exactly the items of each type.

## Data changes

`RequirementTemplate` gets three optional columns: `authority`, `sourceUrl`, `retiredAt`. Nothing is
changed or removed by the migration. The seed then deletes unused dummy rows and retires used ones.

## Security checklist

- **Auth and ownership:** no route gains or loses a login check. The new filters only narrow what an
  existing, already-checked query returns.
- **Cross-tenant test:** not applicable, because templates are shared reference data. A document's
  company check is unchanged.
- **AI boundary:** the AI still only suggests. Retired items are not offered to it.
- **R2 files:** not applicable.
- **Roles:** unchanged.
- **Rate limits:** not applicable, no new paid call.
- **Personal data:** none. The source links are fixed public pages.

## Out of scope

- A CVR lookup or DB25 industry codes (the handoff decided against them for now).
- A `renewalMonths` number, a `Category` table or enum (noted for later in the handoff).
- The landing page's example pictures, which are labelled examples with made-up names.
- REACH and fire safety rows: no official page was verified for them yet.
- Smiley inspection result as a row: it is a label to display, not a document with a date.

## Evidence and review

- **Tests (2026-12-06):** `npm run check`, 156 unit and 87 database tests, and 30 browser tests pass.
- **Sources:** all 20 distinct URLs were opened and answered 200 on 2026-12-06. The rules were
  summarised from search results of the official sites, not from the full legal texts.
- **Limits:** the requirements are a careful starting list, not legal advice, and some apply only
  in some cases (employees, e-commerce, packaging). Their names say so where the page does. The
  dev and production databases get the data when the `migrate` service runs the seed; the dev
  database was not migrated by Claude. Retiring was tested on the test database only.
- **Review (2026-12-06):** round 1 of /review-changes ran on the whole branch (specs 009 to 012 together): 21 findings, 18 fixed in 0b53be1, 3 declined, none sent to an issue. Round 2 has not run, so the status stays `tested`. Details: docs/evidence/010-real-danish-requirements.md.
- **Review round 2 (2026-12-06):** 15 findings across the four specs: 10 fixed (in d357ae7 and d2b6de8), 5 declined nits, none sent to an issue. Round 2 is not closed, so the status stays `tested`.
