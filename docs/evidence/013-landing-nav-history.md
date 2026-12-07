# 013 evidence and review

Test results and review findings for the spec at docs/specs/013-landing-nav-history.md. The spec
keeps the plan and a short result. This file keeps the proof.

## Evidence

Date: 2026-12-07. Commit: 752b4b1.

| Check                                            | Result                                       |
| ------------------------------------------------ | -------------------------------------------- |
| `npm run lint`                                   | 0 errors, 4 warnings (local file, see notes) |
| `npm run check` (lint, format, types)            | FAILED at the format step (local file)       |
| `npm run typecheck` (run on its own)             | clean                                        |
| `npx prettier --check . '!.github/modernize/**'` | clean                                        |
| `npm run test:unit`                              | 166 passed (21 files)                        |
| `npm test` (all Vitest, test database)           | 281 passed (34 files)                        |
| `npm run test:e2e`                               | 46 passed                                    |
| `node test/hook-test/block-destructive.test.mjs` | 64 of 64 passed                              |

| Criterion | Result | Evidence                                                                                                                                                           |
| --------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1         | pass   | landing.spec.ts: "one Back click returns to the page before, after three section links"                                                                            |
| 2         | pass   | landing.spec.ts: "the address bar shows the section and it is on screen"                                                                                           |
| 3         | pass   | landing.spec.ts: "the phone menu behaves the same and closes"                                                                                                      |
| 4         | pass   | landing.spec.ts: "the logo link goes to the top the same way"                                                                                                      |
| 5         | pass   | landing.spec.ts: "a Ctrl click or a middle click opens a new page and leaves this one alone"; landing.test.ts: "leaves a click with a modifier key to the browser" |
| 6         | pass   | landing.spec.ts: "a link with a section in the address opens at that section"                                                                                      |
| 7         | pass   | landing.spec.ts: "Tab goes on from the section after a click, not from the top of the page"                                                                        |

Security checklist: it requires no tests. Every item is "Not applicable" with its reason, because
no route, data, file or paid call changes.

Notes:

- `npm run check` and the lint warnings: the only file reported is
  `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`. It is not part of the
  repo. Its folder's own `.gitignore` hides it from git, but Prettier and ESLint still read it.
- Criterion 5: the browser test presses Ctrl and the middle button on the real link. Cmd is proven
  only by the unit test of the decision function.
- Criteria 2 and 6 also pass on the old plain links, so they only guard against a regression.
- Criterion 7: the test would also pass if nothing had focus (issue #51).

Browser: 2026-12-07, commit b296a90. 6 UI criteria pass, 0 fail, 1 not run.

Chrome on localhost with `npm run dev`. The page to go back to was `/api/health`.

| Criterion | Browser | What was seen                                                                       |
| --------- | ------- | ----------------------------------------------------------------------------------- |
| 1         | pass    | Three header clicks added no history entry, and one back returned to `/api/health`. |
| 2         | pass    | The address showed the section, and its top sat below the header.                   |
| 3         | pass    | At 502px wide: two menu clicks, menu closed, section on screen, one back left.      |
| 4         | pass    | The logo scrolled to the top, set `/#top`, and one back returned.                   |
| 5         | not run | Ctrl click passed (new tab, this page unmoved). Middle and Cmd click were not run.  |
| 6         | pass    | `/#stages` opened scrolled to the section.                                          |
| 7         | pass    | Tab after a click went to a control inside that section.                            |

- Back was sent with `history.back()`, not the browser's button, because the browser tool's own
  back command answered "Cannot find a next page in history".
- Middle click: the browser tool cannot send it. Cmd does not exist on Windows.
- Console on the landing page: no errors seen. Failed requests on the landing page: none seen.
- Console on `/dashboard`: `PrismaClientKnownRequestError`, the table `public.User` does not
  exist. The development database volume was new and had no migrations applied.

Accepted by the developer on 2026-12-07, before the PR, without further runs:

- `npm run check` failing on the local `.github/modernize/` file (issue #53).
- Criterion 5 in the browser: middle click and Cmd click not run.

## Review

### Round 1

Date: 2026-12-06. Commit: e3b261e.

| Review   | Result                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------- |
| Spec     | ran (review-code subagent)                                                                     |
| Bug      | ran (/code-review medium, origin/main..HEAD). No finding was in a file outside the saved diff. |
| Security | ran (/security-review rules, applied by hand to the product code diff). No finding.            |

| #   | Severity | File and line                                         | Finding                                                                                                                                                                      | Source    | Decision                                                    |
| --- | -------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------- |
| F1  | major    | test/e2e-test/landing.spec.ts (phone menu test)       | Said the phone menu test cannot fail on "menu closes". Not true: the button reads "Close" while the menu is open, so "Menu" visible proves it closed.                        | Spec      | declined: false positive, the button reads Close while open |
| F2  | major    | test/e2e-test/landing.spec.ts, spec criterion 5       | Criterion 5 is proven only for the decision function. No browser test presses Ctrl or the middle button on the real link. The evidence still says "pass".                    | Spec      | fixed in Step 4                                             |
| F3  | minor    | components/landing/sectionLink.tsx:34                 | The phone menu closes only when the click is taken over. A Ctrl+click or a missing id leaves it open, where the old code closed it on every click.                           | Spec, Bug | declined: right for Ctrl+click, ids are tested              |
| F4  | minor    | test/e2e-test/landing.spec.ts (Tab test)              | `closest(...) !== null` on an optional chain would pass if activeElement were null. In practice it is never null.                                                            | Spec      | issue #51                                                   |
| F5  | minor    | components/landing/sectionLink.tsx:33                 | `replaceState(null, ...)` drops history.state, which the App Router uses. Next 16.5 patches replaceState and copies its state over (app-router.js), and the Back tests pass. | Spec, Bug | declined: Next keeps its state                              |
| F6  | nit      | components/landing/sectionLink.tsx                    | The handler ignores an anchor's `target` and `download`. No link uses them today.                                                                                            | Bug       | declined: nit                                               |
| F7  | nit      | app/page.tsx and the five sections                    | `focus:outline-none` hides the focus ring on the section containers. They are focused by script only.                                                                        | Bug       | declined: nit                                               |
| F8  | nit      | docs/specs/013-landing-nav-history.md:44              | The security checklist says "two client components", but a third (`sectionLink.tsx`) was added.                                                                              | Spec      | declined: nit                                               |
| F9  | nit      | docs/specs/013-landing-nav-history.md (Limits bullet) | The Limits bullet has long lines.                                                                                                                                            | Spec      | declined: nit                                               |
| F10 | nit      | test/e2e-test/landing.spec.ts (criterion 6 test)      | Repeats `goto("/login")`, which `beforeEach` already did.                                                                                                                    | Spec      | declined: nit                                               |

### Round 2

Date: 2026-12-07. Commit: 30465c1.

| Review   | Result                                                                      |
| -------- | --------------------------------------------------------------------------- |
| Spec     | ran (review-code subagent)                                                  |
| Bug      | ran (/code-review medium, e3b261e..HEAD)                                    |
| Security | ran (/security-review rules, one subagent on the round 2 diff). No finding. |

| #   | Severity | File and line                                    | Finding                                                                                                                             | Source    | Decision      |
| --- | -------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------- |
| F11 | minor    | test/e2e-test/landing.spec.ts:109                | The scroll position is read right after `scrollTo` on a page that scrolls smoothly, so the test could fail at random. Not seen yet. | Spec, Bug | issue #52     |
| F12 | minor    | docs/specs/013-landing-nav-history.md:3          | Status is tested while `npm run check` is recorded as failed, on a local file that is not in the repo.                              | Spec      | issue #53     |
| F13 | nit      | test/e2e-test/landing.spec.ts:117                | The Ctrl click test does not wait for hydration, so it could pass on the plain anchor without the click handler.                    | Bug       | issue #52     |
| F14 | nit      | test/e2e-test/landing.spec.ts:113                | The test hardcodes `Control`, so it would fail on macOS. CI runs on Linux.                                                          | Bug       | declined: nit |
| F15 | nit      | docs/specs/013-landing-nav-history.md:135        | The review line still says "1 to fix", but Step 4 is done.                                                                          | Spec      | declined: nit |
| F16 | nit      | docs/evidence/013-landing-nav-history.md (table) | A unit test name in the criteria table is cut short.                                                                                | Spec      | declined: nit |
