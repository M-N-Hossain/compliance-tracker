# 012 evidence and review

Test results and review findings for the spec at docs/specs/012-dashboard-documents-redesign.md. The spec
keeps the plan and a short result. This file keeps the proof.

## Evidence

The test results are in the spec's "Evidence and review" section. This file was created by
/review-changes, so the per-criterion table has not been written yet.

## Review

### Round 1

Date: 2026-12-06. Commit: 1526dd5.

This branch holds specs 009 to 012 on purpose, so one review covered all four and the findings are
split by spec. Finding numbers are shared across the four evidence files.

| Review   | Result                                                                           |
| -------- | -------------------------------------------------------------------------------- |
| Spec     | ran, against all four specs                                                      |
| Bug      | ran (medium), nothing set aside                                                  |
| Security | ran by reading the new auth, OTP, email and delete code, not by a separate agent |

| #   | Severity | File and line                                               | Finding                                                                                                            | Source | Decision         |
| --- | -------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------ | ---------------- |
| F7  | minor    | docs/specs/012-dashboard-documents-redesign.md, criterion 5 | The spec says 36px, the code is 32px (min-h-8), as the developer asked later. No test measures it.                 | Spec   | fixed in 0b53be1 |
| F11 | minor    | dashboard and documents pages                               | Criteria 1, 2, 3 and 6 have no test and were judged by eye. Spec 009 criterion 9 (login look) was also not opened. | Spec   | fixed in 0b53be1 |
| F12 | minor    | test/e2e-test/confirm-upload.spec.ts                        | The filter chip test never shows a document under the Expiring or expired filter.                                  | Spec   | fixed in 0b53be1 |
| F18 | nit      | dashboard and documents pages, commits e963d04 to 1526dd5   | Magic offsets (md:-left-8.75, md:pl-52) and five tiny style commits.                                               | Spec   | declined: nit    |

Round 2 has not run. The developer asked for every finding to be fixed in one go, so the fixes did not go through /build and /test steps. Tests after the fixes: 270 Vitest and 39 browser tests pass, `npm run check` is clean.

### Round 2

Date: 2026-12-06. Commit: c89b8e1. Reviewed only the changes since round 1 (1526dd5).

| Review   | Result                                                                              |
| -------- | ----------------------------------------------------------------------------------- |
| Spec     | ran                                                                                 |
| Bug      | ran (the first run looked at the wrong range, so it was run again on 1526dd5..HEAD) |
| Security | ran by reading the changed code, not by a separate agent                            |

| #   | Severity | File and line                                           | Finding                                                                                                        | Source | Decision         |
| --- | -------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------ | ---------------- |
| F29 | minor    | test/e2e-test/confirm-upload.spec.ts, confirmedDocument | The helper can pick a retired checklist item, which the dashboard hides, so the tests could be wrong or flaky. | Spec   | fixed in d2b6de8 |

Round 2 is not closed yet: /review-changes still has to show the developer the fix diff. Tests after the fixes: 277 Vitest and 39 browser tests pass, `npm run check` is clean.
