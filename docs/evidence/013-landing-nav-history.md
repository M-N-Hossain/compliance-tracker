# 013 evidence and review

Test results and review findings for the spec at docs/specs/013-landing-nav-history.md. The spec
keeps the plan and a short result. This file keeps the proof.

## Evidence

Date: 2026-12-06. Commit: 30c965b.

| Check                                            | Result                |
| ------------------------------------------------ | --------------------- |
| `npm run check` (lint, format, types)            | clean                 |
| `npm run test:unit`                              | 166 passed (21 files) |
| `npm test` (all Vitest, test database)           | 281 passed (34 files) |
| `npm run test:e2e`                               | 45 passed             |
| `node test/hook-test/block-destructive.test.mjs` | 64 of 64 passed       |

| Criterion | Result | Evidence                                                                                                                                                 |
| --------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1         | pass   | landing.spec.ts: "one Back click returns to the page before, after three section links"                                                                  |
| 2         | pass   | landing.spec.ts: "the address bar shows the section and it is on screen"                                                                                 |
| 3         | pass   | landing.spec.ts: "the phone menu behaves the same and closes"                                                                                            |
| 4         | pass   | landing.spec.ts: "the logo link goes to the top the same way"                                                                                            |
| 5         | pass   | landing.test.ts: "leaves a click with a modifier key to the browser (new tab, new window, download)" and "leaves a middle or right click to the browser" |
| 6         | pass   | landing.spec.ts: "a link with a section in the address opens at that section"                                                                            |
| 7         | pass   | landing.spec.ts: "Tab goes on from the section after a click, not from the top of the page"                                                              |

Browser: 2026-12-06, commit 8d30051. 6 UI criteria pass, 0 fail, 1 not run (criterion 3).

| Criterion | Browser result | What I saw                                                                                                                                                            |
| --------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1         | pass           | Three header clicks left history.length at 3. One Back went to /login.                                                                                                |
| 2         | pass           | URL showed #stages, #who-its-for, #ai-control. The section was on screen and had focus.                                                                               |
| 3         | not run        | The browser window would not go below 1536 px wide, so the phone menu never showed. The Playwright test covers it.                                                    |
| 4         | pass           | From scroll 2000, the logo set #top, scrolled to 0 and history.length stayed 3.                                                                                       |
| 5         | pass           | Ctrl+click on "How it works" opened a new tab at #how-it-works. The first tab kept its URL and history. Middle click was not tried, as the tool has no middle button. |
| 6         | pass           | /#stages opened with the Stages section on screen.                                                                                                                    |
| 7         | pass           | After a click on "Who it's for", Tab focused the first summary inside that section.                                                                                   |

Console errors: none. Network requests: the tool recorded none, so that is not proof of no failures.

Security checklist: it requires no tests. Every item is "Not applicable" with its reason, because
no route, data, file or paid call changes.

Notes:

- Criterion 5: the unit test proves the decision function leaves those clicks alone. No test presses
  Ctrl or the middle button on the real link, so that half waits for /ui-test.
- Criteria 1, 3 and 4 were also run against the old plain links during step 3 and failed there, and
  criterion 7 failed when the focus line was removed. This run is on the final code.
- Criteria 2 and 6 pass on the old links too, because native anchors already did this. They guard
  against the new code breaking it.

## Review

Not run yet. /review-changes adds a "### Round N" heading here for each round.
