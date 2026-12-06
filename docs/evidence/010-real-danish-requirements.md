# 010 evidence and review

Test results and review findings for the spec at docs/specs/010-real-danish-requirements.md. The spec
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

| #   | Severity | File and line                                                                                                            | Finding                                                                                                                                                                                                                                          | Source | Decision         |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---------------- |
| F1  | major    | utils/category.ts:20 and app/api/documents/[id]/route.ts:67                                                              | The checklist dropdown shows a retired item to any company with a document on it, but the PATCH route accepts a retired item only for the document that already holds it. A user who picks it on a second document gets 'Not on your checklist'. | Bug    | fixed in 0b53be1 |
| F2  | major    | app/api/company/classify/route.ts, app/api/documents/route.ts, app/api/documents/[id]/route.ts, app/api/company/route.ts | Criterion 6 (retired items are skipped) has code in four routes and no test for any of them, nor for the PATCH exception.                                                                                                                        | Spec   | fixed in 0b53be1 |
| F6  | minor    | app/api/admin/pending/[id]/route.ts:82                                                                                   | Approving a request whose name matches a retired row uses an upsert with an empty update, so the row stays retired and the approval has no visible effect.                                                                                       | Bug    | fixed in 0b53be1 |
| F14 | minor    | docs/specs/010-real-danish-requirements.md                                                                               | Criterion 1 says 25 rows and no test asserts the count.                                                                                                                                                                                          | Spec   | fixed in 0b53be1 |

Round 2 has not run. The developer asked for every finding to be fixed in one go, so the fixes did not go through /build and /test steps. Tests after the fixes: 270 Vitest and 39 browser tests pass, `npm run check` is clean.

### Round 2

Date: 2026-12-06. Commit: c89b8e1. Reviewed only the changes since round 1 (1526dd5).

| Review   | Result                                                                              |
| -------- | ----------------------------------------------------------------------------------- |
| Spec     | ran                                                                                 |
| Bug      | ran (the first run looked at the wrong range, so it was run again on 1526dd5..HEAD) |
| Security | ran by reading the changed code, not by a separate agent                            |

| #   | Severity | File and line                      | Finding                                                                                                                                              | Source | Decision      |
| --- | -------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------- |
| F34 | nit      | app/api/documents/[id]/route.ts:64 | The save route now allows a retired item on a different document of a company that holds it. This is the same rule as the dropdown, on purpose (F1). | Bug    | declined: nit |

Round 2 is not closed yet: /review-changes still has to show the developer the fix diff. Tests after the fixes: 277 Vitest and 39 browser tests pass, `npm run check` is clean.
