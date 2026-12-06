# 009: Auth redesign, email verification and landing navigation

**Status:** tested

**Type:** slice

**Depends on:** none

## Problem

Three changes the developer asked for, built on one branch so they can be tested by
hand together (an exception for this task, normally each would be its own slice):

1. Login, sign-up and company setup look plain. Design B ("split screen") from the
   design preview was chosen: a teal brand panel on the left, the form on the right.
2. Anyone can sign up with an email address they do not own. A new step checks the
   address with a 6 digit code (OTP) sent by email. The sign-up flow becomes:
   Account, Verify email, Company, then the dashboard.
3. The landing page is one long scroll. Its sections get ids, and the header gets
   links that scroll to them, next to the Log in or Dashboard button.

## User stories

- As a new user, I want the sign-up steps shown on screen, so that I know how much is left.
- As a new user, I want to prove my email with a code, so that nobody can register an
  address that is not theirs.
- As a visitor, I want links in the header to the parts of the landing page, so that I
  can jump to what I care about.

## Acceptance criteria

1. Given a new visitor, when they sign up, then the account is created unverified, a
   6 digit code is emailed and they land on `/verify-email`.
2. Given the right code within 10 minutes, when it is submitted, then the email is marked
   verified and the user goes to `/company/setup`.
3. Given a wrong code, when it is submitted, then it is refused with a message, and
   after 5 wrong codes the code is dead and the user must ask for a new one.
4. Given an expired code, when it is submitted, then it is refused.
5. Given "send a new code", when it is used, then the old code stops working, the new one
   works, and a second request within 30 seconds is refused.
6. Given an unverified user, when they open `/dashboard`, `/documents` or `/company/setup`,
   or call `POST /api/company`, then they are sent to `/verify-email` or get 403.
7. Given a user that existed before this change, when they log in, then they are already
   verified and nothing changes for them.
8. Given the landing page, when a visitor clicks a header link, then the page scrolls to
   that section, and on a phone the links are in a menu.
9. Given login, sign-up, verify and company setup, when they are shown, then they use the
   split-screen look, and sign-up, verify and company setup show "Step 1, 2 or 3 of 3".
10. Given the code is stored, when the database is read, then only a keyed hash of it is there,
    never the code.

## Data changes

- `User.emailVerifiedAt DateTime?`. The migration sets it to the migration time for every
  existing user, so nobody is locked out.
- New table `EmailOtp` (one row per user, replaced on each new code): `userId` (unique),
  `codeHash`, `expiresAt`, `attempts`, `sentAt`.

## Security checklist

- **Auth and ownership:** `/api/verify-email` and `/api/verify-email/resend` read the user from
  the session, never from the body. `POST /api/company` and the workspace and setup pages check
  `emailVerifiedAt` themselves, not only the proxy.
- **Cross-tenant test:** not applicable. The code belongs to the logged-in user only, and no
  company data is read.
- **AI boundary:** not applicable, because no model is called.
- **R2 files:** not applicable.
- **Roles:** any logged-in user may verify their own email. Admins are not special.
- **Rate limits:** 5 wrong attempts per code, 30 seconds between emails. Wrong attempts carry over
  to a new code while the old one is alive, so after 5 the user waits until that code expires
  (10 minutes) before a new one is sent. This also limits the
  cost of the email provider. IP rate limiting is still issue #9.
- **Personal data:** the email address is sent to the email provider (Resend) and never logged.
  The code is stored as an HMAC-SHA256 hash keyed with `AUTH_SECRET` and compared in constant time.
  Without `RESEND_API_KEY` the code is printed to the server console in development only, and
  never in production.

## Out of scope

- Password reset, "log in with a code", changing email later.
- IP rate limiting (issue #9).
- Re-skinning the dashboard, documents and admin pages.
- A custom domain or a sender-address setup for Resend (the developer does this in their account).

## Evidence and review

- **Tests (2026-12-06):** `npm run check`, all Vitest (230, including 82 database tests) and
  browser (30) pass, and the hook test (64) passes. The migration has no drift against
  `schema.prisma` (`prisma migrate diff`).
- **Criteria:** 1 to 7 and 10 by `test/api-test/verify-email.db.test.ts` and
  `test/util-test/otp.test.ts`, 1, 2, 5 and 6 also in the browser (`verify-email.spec.ts`,
  `smoke.spec.ts`). 8 by `landing.spec.ts` and `landing.test.ts`. 9 by eye in the browser
  (login was not opened, sign-up, verify, company setup and the landing page were).
  Criterion 7 (users from before this change) rests on the migration's `UPDATE` and was not run
  against old data.
- **Limits:** no real email was sent: Resend is not set up yet, so the dev fallback (code printed
  in the terminal) is what ran. The migration is not yet applied to the development database.
  A user who typed a wrong email address has no way to change it yet. `/review-changes` and CI
  have not run. The grey block over the code boxes in browser screenshots is the screenshot
  tool hiding one-time-code fields, not the page.

## Steps

### Step 1: Spec

- Files: `docs/specs/009-ui-overhaul.md`
- Commit: `docs: add spec 009 for the auth redesign, email verification and landing nav`

### Step 2: Split-screen look for login, sign-up and company setup

- Files: `components/auth/` (new: shell, stepper, field styles), `app/(auth)/`, `app/(onboarding)/`
- Tests: existing browser tests keep passing (labels and button names are unchanged), `/ui-test` by eye.
- Commit: `feat: split-screen look for login, sign-up and company setup`

### Step 3: Landing page navigation

- Files: `components/landing/*`, `app/globals.css`, `app/page.tsx`, `utils/landing.ts`
- Tests: unit test that every nav link points at an id that exists; browser test for the scroll.
- Commit: `feat: add section links to the landing page header`

### Step 4: Email verification

- Files: `prisma/schema.prisma`, migration, `utils/otp.ts`, `lib/email.ts`, `lib/otp.ts`,
  API routes, `/verify-email` page, guards, tests
- Tests: unit (code, hash, expiry rules), API with database (criteria 2 to 7 and 10),
  browser (sign-up through the dashboard)
- Commit: `feat: verify the email with a 6 digit code before company setup`
- **Review (2026-12-06):** round 1 of /review-changes ran on the whole branch (specs 009 to 012 together): 21 findings, 18 fixed in 0b53be1, 3 declined, none sent to an issue. Round 2 has not run, so the status stays `tested`. Details: docs/evidence/009-ui-overhaul.md.
- **Review round 2 (2026-12-06):** 15 findings across the four specs: 10 fixed (in d357ae7 and d2b6de8), 5 declined nits, none sent to an issue. Round 2 is not closed, so the status stays `tested`.
