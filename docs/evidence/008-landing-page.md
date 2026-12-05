# 008 evidence and review

Test results and review findings for the spec at docs/specs/008-landing-page.md.
The spec keeps the plan and a short result. This file keeps the proof.

## Evidence

Date: 2026-12-05. Commit: 6021350.

| Check                                            | Result                                        |
| ------------------------------------------------ | --------------------------------------------- |
| `npm run lint`                                   | pass, exit 0                                  |
| `npm run check`                                  | pass, exit 0                                  |
| `npm run test:unit`                              | pass, 123 of 123                              |
| `npm test`                                       | pass, 189 of 189                              |
| `npm run test:e2e`                               | pass, 26 of 26                                |
| `node test/hook-test/block-destructive.test.mjs` | pass, 64 of 64                                |
| `npm run build`, first run                       | FAIL, exit 1, `SecurityFatalError` (see note) |
| `npm run build`, retry                           | pass, exit 0                                  |

| Criterion | Result | Evidence                                                                              |
| --------- | ------ | ------------------------------------------------------------------------------------- |
| 1         | pass   | landing.spec: "a visitor sees the landing page and can get to sign-up and login"      |
| 2         | pass   | landing.spec: "a logged-in user gets a way to the dashboard instead"                  |
| 3         | pass   | isLoggedIn.test: "treats a session that cannot be read as logged out"                 |
| 4         | pass   | landing.test: "dates the example from the given day" (two days)                       |
| 5         | pass   | landing.test: "has the four business types, each listing only its own seed templates" |
| 6         | pass   | landing.spec: "a business type opens by mouse and by keyboard"                        |
| 7         | pass   | browser: sections in design order, two example labels, legal note                     |
| 8         | pass   | browser, 375px: no sideways scroll, stages stacked, arrows down                       |
| 9         | pass   | browser: computed fonts are IBM Plex Sans and IBM Plex Mono                           |
| 10        | pass   | build retry, route table: `ƒ /` (Dynamic)                                             |

| Security checklist test                             | Result                                              |
| --------------------------------------------------- | --------------------------------------------------- |
| Auth: an unreadable session counts as logged out    | ran, pass (isLoggedIn.test)                         |
| Auth: an error that belongs to Next.js is passed on | ran, pass (isLoggedIn.test, with a real `redirect`) |
| Cross-tenant test                                   | not applicable, the page reads no company data      |

Notes:

- Build: the first run printed the route table and then stopped with "Your version
  of Next.js is affected by a known security vulnerability". The retry passed with
  no code change. This is issue #41.
- Criterion 1: the browser test follows the first "Create an account" and the first
  "Log in" link only, and checks for the starter page by the text "To get started".
- Criterion 3: proven on `isLoggedIn` with a mocked `auth` that throws. No test
  renders the whole page with a failing session.
- Criteria 7 and 9: wording was compared with the prototype's text by script, and
  fonts were read from the computed styles.
- Criterion 8: checked in a 375px wide frame inside desktop Chrome, not on a phone.
- The arrow for review finding F1 shows on each row and turns when a row opens.
  Safari was not tried.
- Review nit F11 is visible at 375px: each description wraps under the arrow, not
  under the business name.
- Browser tests run on this machine only. CI does not run them.
- The browser test server log has 3 lines matching "destination stream errored".
  All tests passed. The cause was not investigated.

Browser: 2026-12-05, commit 27c2f88. 3 UI criteria pass, 0 fail, 0 not run.

- Logged out only. The logged-in view was not opened (criterion 2 has a browser
  test).
- Console: each load of `/` logged `JWTSessionError`, "no matching decryption
  secret", from `isLoggedIn`. The page showed as logged out. A leftover cookie
  signed with another secret is the likely cause, not verified.
- Failed network requests: none seen on the first tracked load.
- The Next.js development overlay also warned that 16.4.3 has a known security
  vulnerability (issue #41).

## Review

### Round 1

Date: 2026-12-05. Commit: 5205b43.

| Review   | Result |
| -------- | ------ |
| Spec     | ran    |
| Bug      | ran    |
| Security | ran    |

| #   | Severity | File and line                               | Finding                                                                                  | Source    | Decision        |
| --- | -------- | ------------------------------------------- | ---------------------------------------------------------------------------------------- | --------- | --------------- |
| F1  | major    | components/landing/whoItHelps.tsx:12        | The business type rows show no sign that they open: `flex` removes the native triangle   | Spec, Bug | fixed in Step 5 |
| F2  | nit      | docs/specs/007-design-landing-page.md:128   | "Slices" still says "None yet" although slice 008 builds the design                      | Bug       | fixed in Step 5 |
| F3  | nit      | test/e2e-test/landing.spec.ts:1             | The opening comment only describes the file                                              | Bug       | declined: nit   |
| F4  | nit      | utils/landing.ts:63                         | The example row "Fire safety inspection" is not a seed template                          | Spec      | declined: nit   |
| F5  | nit      | components/landing/folderVsChecklist.tsx:18 | The made-up file names have no example label of their own                                | Spec      | declined: nit   |
| F6  | nit      | test/util-test/landing.test.ts:27           | Only one badge text is asserted, and no detail text                                      | Spec      | declined: nit   |
| F7  | nit      | test/e2e-test/landing.spec.ts:16            | Only the first account links are followed, and the starter page is checked by one string | Spec      | declined: nit   |
| F8  | nit      | components/landing/howItWorks.tsx:17        | "30 days" is typed into the text instead of coming from `EXPIRING_SOON_DAYS`             | Spec      | declined: nit   |
| F9  | nit      | components/landing/statusBadge.tsx:3        | The status colours repeat the dashboard's                                                | Spec      | declined: nit   |
| F10 | nit      | app/page.tsx:15                             | The expiring example is picked by its position in the list                               | Spec      | declined: nit   |

The security review found nothing at high or medium severity that met its
confidence bar. This does not prove the code is safe.

### Round 2

Date: 2026-12-05. Commit: a938090.

| Review   | Result |
| -------- | ------ |
| Spec     | ran    |
| Bug      | ran    |
| Security | ran    |

| #   | Severity | File and line                        | Finding                                                                                 | Source    | Decision      |
| --- | -------- | ------------------------------------ | --------------------------------------------------------------------------------------- | --------- | ------------- |
| F11 | nit      | components/landing/whoItHelps.tsx:17 | On a narrow screen the description will likely wrap under the arrow, not under the name | Spec, Bug | declined: nit |
| F12 | nit      | docs/specs/008-landing-page.md:101   | The spec's review line still said F1 and F2 were not fixed                              | Spec, Bug | declined: nit |

The security review found nothing at high or medium severity that met its
confidence bar. This does not prove the code is safe. F12 no longer applies,
because recording this round rewrote that line.
