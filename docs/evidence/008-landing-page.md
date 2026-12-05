# 008 evidence and review

Test results and review findings for the spec at docs/specs/008-landing-page.md.
The spec keeps the plan and a short result. This file keeps the proof.

## Evidence

Date: 2026-12-05. Commit: 50acf3d.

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

| Criterion | Result  | Evidence                                                                              |
| --------- | ------- | ------------------------------------------------------------------------------------- |
| 1         | pass    | landing.spec: "a visitor sees the landing page and can get to sign-up and login"      |
| 2         | pass    | landing.spec: "a logged-in user gets a way to the dashboard instead"                  |
| 3         | pass    | isLoggedIn.test: "treats a session that cannot be read as logged out"                 |
| 4         | pass    | landing.test: "dates the example from the given day" (two days)                       |
| 5         | pass    | landing.test: "has the four business types, each listing only its own seed templates" |
| 6         | pass    | landing.spec: "a business type opens by mouse and by keyboard"                        |
| 7         | ui-test | waits for /ui-test                                                                    |
| 8         | ui-test | waits for /ui-test                                                                    |
| 9         | ui-test | waits for /ui-test                                                                    |
| 10        | pass    | build retry, route table: `ƒ /` (Dynamic)                                             |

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
- Criteria 7, 8 and 9: layout, wording and fonts, checked by eye in /ui-test.
- Browser tests run on this machine only. CI does not run them.
- The browser test server log has 3 lines matching "destination stream errored".
  All tests passed. The cause was not investigated.

## Review

Not run yet. /review-changes adds a "### Round N" heading here for each round.
