# 012: Dashboard and documents redesign

**Status:** tested

**Type:** slice

**Depends on:** none. Built on the same branch as 009 to 011 at the developer's request (an exception for this task).

## Problem

The dashboard and documents pages looked plainer than the landing, login and sign-up pages. They
now share the brand green, and the dashboard gives users a reason to stay: what needs them now,
and how far along they are. The design was picked from option A of a clickable preview.

## Acceptance criteria

1. Given any signed-in page, when it loads, then the header is brand green, with the active link and
   Sign out styled for the dark background.
2. Given the dashboard, when it loads, then a green hero shows the company, the Upload button and
   "covered of total" with a progress bar that carries its value as text and as a progressbar role.
3. Given items that are not covered, when the dashboard loads, then "Needs your attention" lists up
   to three, most urgent first, each with its action. The full checklist below still lists all items.
4. Given the documents page, when it loads, then filter chips show counts for All, Not confirmed and
   Expiring or expired, and choosing one narrows the list. The filter is a link, so the server does it.
5. Given the edit form, when it is open, then Save, Cancel and Delete are slim (32px).
6. Given a confirmed document with a date, when it is listed, then a small pill says Valid,
   Expiring soon or Expired.

## Security checklist

- **Auth and ownership:** no new routes or queries beyond the existing company-scoped ones. The filter
  value is read from the URL and only compared against two known words, so it cannot reach a query.
- **AI boundary, R2 files, roles, rate limits, personal data:** not applicable, because nothing here
  reads or writes any of them.

## Out of scope

- Phone layout of the hero beyond wrapping, and a dark mode.
- The landing page, login and sign-up (already done in 009).

## Evidence and review

- **Tests (2026-12-06):** `npm run check`, all Vitest (252) and browser (34) pass. One new browser test
  covers the chip counts and filtering. Screenshots of both pages were compared with the design.
- **Limits:** the 3-item attention list and "Valid" pill are new wording, not in the old tests.
  The exact pill and hero look is judged by eye, not by a test.
- **Review (2026-12-06):** round 1 of /review-changes ran on the whole branch (specs 009 to 012 together): 21 findings, 18 fixed in 0b53be1, 3 declined, none sent to an issue. Round 2 has not run, so the status stays `tested`. Details: docs/evidence/012-dashboard-documents-redesign.md.
- **Review round 2 (2026-12-06):** 15 findings across the four specs: 10 fixed (in d357ae7 and d2b6de8), 5 declined nits, none sent to an issue. Round 2 is not closed, so the status stays `tested`.
