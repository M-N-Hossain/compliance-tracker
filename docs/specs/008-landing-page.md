# 008: Landing page on the front page

**Status:** submitted

**Type:** slice

**Depends on:** 007 (design). Its spec is on branch `proto/007-landing-page` and
is brought onto this slice's branch, so both reach `main` in the same PR.

## Problem

The front page `/` is still the Next.js starter page, also on the live site. A
visitor from a small company cannot tell what Compliance Tracker does, whether it
is for their business, or how to get in. Design 007 chose version F, "Paper to
checklist". This slice builds it as the real page.

The prototype is the reference for the look and the wording. Its code is
throwaway: the page is written again, without the switcher and the other
versions.

The starter pictures `public/next.svg` and `public/vercel.svg` are deleted with
the starter page.

## User stories

- As a visitor from a small company, I want to understand what the app does and
  whether it fits my kind of business, so that I can decide to try it.
- As a visitor, I want to see what happens to a certificate and what the result
  looks like, so that I know what I would get before creating an account.
- As a logged-in user, I want a direct way from the front page to my dashboard, so
  that I do not have to log in again.

## Acceptance criteria

1. Given a visitor who is not logged in, when they open `/`, then it shows the
   heading "From a certificate PDF to a clear answer: are we covered?", "Create an
   account" leads to `/register` and "Log in" leads to `/login`, and nothing from
   the Next.js starter page is left.
2. Given a logged-in user, when they open `/`, then "Go to dashboard" leads to
   `/dashboard`, and "Create an account" and "Log in" are not shown.
3. Given reading the session throws an error, when `/` is rendered, then the page
   treats the visitor as logged out instead of failing.
4. Given any current day, when the example data is built, then the expired
   example is dated 32 days before it, the expiring one 22 days after it with the
   badge "22 days left", and the covered one 283 days after it, and each status
   agrees with the dashboard's own status rule.
5. Given the "Who it helps" section, when its list is compared with the seed data,
   then it has the four business types and every certificate name in it is a seed
   template of that type.
6. Given the "Who it helps" section, when a visitor opens a business type with the
   mouse or the keyboard, then its certificates are shown.
7. Given the page, when it is read from top to bottom, then it has the sections of
   design 007's decision in that order, with the prototype's wording, both
   pictures with made-up data are labelled as examples, and the checklist note
   says it is not legal advice or a complete list.
8. Given a window 375px wide, when the page is shown, then there is no sideways
   scrolling, the three certificate stages are stacked and the arrows point down.
9. Given the page is shown, when its fonts are inspected, then text uses IBM Plex
   Sans and the small labels and file names use IBM Plex Mono.
10. Given the finished branch, when the app is built, then `/` is rendered on each
    request, so the example dates and the buttons are not frozen at build time.

## Security checklist

- **Auth and ownership:** no route handler or server action changes. The page only
  asks whether there is a session, to choose which buttons to show. `/dashboard`
  keeps its own checks. A session read that fails counts as logged out, and the
  error handling must still let Next.js's own control errors through.
- **Cross-tenant test:** not applicable, because the page reads and shows no
  company data.
- **AI boundary:** not applicable, because nothing calls the model and no model
  output is saved or shown. The "AI suggestion" in the picture is fixed example
  text.
- **R2 files:** not applicable, because no file is stored or served.
- **Roles:** the page is public. Admins and users see the same logged-in version.
- **Rate limits:** the page makes no paid call. It invites sign-ups while there is
  no rate limit yet (issue #9). The developer accepted this in design 007.
- **Personal data:** none is shown. The page does not print the session's email or
  id. Example names and dates are made up, and tests use synthetic users only.

## Out of scope

- Changes to other screens, including applying IBM Plex to them.
- Rate limiting (issue #9) and the Next.js upgrade (issue #41).
- A demo login, dark mode, analytics, a contact form, pricing, a privacy notice,
  a footer, and sharing images or other search engine settings.
- Reading the checklist from the database. The "Who it helps" list is fixed text,
  checked against the seed data.
- README changes.
- Deleting the other starter files in `public/`.

## Evidence and review

- **Tests (2026-12-05, 6021350):** lint, check, unit (123), all Vitest (189),
  browser (26) and hook (64) pass. `npm run build` failed once and passed on a
  retry. All 10 criteria
  pass, 7, 8 and 9 in the browser (27c2f88).
- **Limits:** the first build run stopped with the Next.js security warning
  (issue #41). Criterion 1 follows only the first "Create an account" and "Log in"
  links. Criterion 3 is proven on the session helper with a fake error, not on the
  rendered page. The F1 arrow has no
  test. The 375px check used a frame in desktop Chrome, logged out only. CI does
  not run the browser tests.
- **Review:** 2 rounds. 2 findings fixed (F1 and F2), 10 nits declined and no
  issue opened.

Full tables and findings: docs/evidence/008-landing-page.md.

## Steps

### Step 1: Example data for the page

- Files: `utils/landing.ts` (new: the business types with their certificates, and
  a function that builds the example rows for a given day),
  `test/util-test/landing.test.ts` (new), `docs/specs/007-design-landing-page.md`
  (copied from `proto/007-landing-page`), `docs/specs/008-landing-page.md`
- Tests:
  - unit: for a fixed day, and for one across a new year, the example dates are
    -32, +22 and +283 days, the expiring badge says "22 days left", and each
    status equals what `getStatus` returns (criterion 4)
  - unit: there are four business types and every certificate name is in
    `prisma/seed.ts` under that type's category (criterion 5)
- Commit: `feat: add example data for the landing page`
- Done: yes

### Step 2: A session check that never breaks the page

- Files: `lib/isLoggedIn.ts` (new), `test/util-test/isLoggedIn.test.ts` (new)
- Tests:
  - unit, with `auth` mocked: a thrown error gives "logged out", and an error
    that belongs to Next.js is still passed on (criterion 3 and the security
    checklist's auth line)
- Commit: `feat: treat an unreadable session as logged out`
- Done: yes

### Step 3: Replace the starter page with the top of the new one

- Files: `app/page.tsx`, `components/landing/` (new: header, account buttons,
  headline, the three certificate stages, "a folder of files" next to "a
  checklist", both labelled as examples, IBM Plex on this page only),
  `public/next.svg` and `public/vercel.svg` (deleted),
  `test/e2e-test/landing.spec.ts` (new)
- Tests:
  - browser: logged out, the heading is shown, "Create an account" leads to
    `/register`, "Log in" leads to `/login` and the starter text is gone
    (criterion 1)
  - browser: a newly registered user sees "Go to dashboard" leading to
    `/dashboard`, and neither "Create an account" nor "Log in" (criterion 2)
- Commit: `feat: replace the starter page with the landing page`
- Done: yes

### Step 4: The sections below

- Files: `app/page.tsx`, `components/landing/` (who it helps, how it works, AI you
  stay in control of, the closing call to action, the checklist note),
  `test/e2e-test/landing.spec.ts`
- Tests:
  - browser: a business type opens with a click, another with the keyboard, and
    each then shows its certificates (criterion 6)
- Commit: `feat: add the remaining landing page sections`
- Done: yes

### Step 5 (review findings F1 and F2): Show that business types open

- Files: `components/landing/whoItHelps.tsx`, `docs/specs/007-design-landing-page.md`,
  `docs/specs/008-landing-page.md`, `docs/evidence/008-landing-page.md`
- Tests: no new test, because this is styling and a docs line. The browser test of
  criterion 6 must still pass, and /ui-test checks the arrow by eye.
- Commit: `fix: show that the business types can be opened`
- Done: yes

### Checked outside the steps

- `/ui-test`, by eye in the browser: section order, wording and labels
  (criterion 7), the 375px layout (criterion 8) and the fonts (criterion 9).
- `/test`, by command output: the route table of `npm run build` shows `/` as
  rendered on request (criterion 10). The build may stop once with the Next.js
  security warning (issue #41).
