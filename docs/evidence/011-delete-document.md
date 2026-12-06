# 011 evidence and review

Test results and review findings for the spec at docs/specs/011-delete-document.md. The spec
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

| #   | Severity | File and line                   | Finding                                                                                  | Source | Decision         |
| --- | -------- | ------------------------------- | ---------------------------------------------------------------------------------------- | ------ | ---------------- |
| F9  | minor    | app/api/documents/[id]/route.ts | No test covers the branch where the R2 delete succeeds and the database step then fails. | Spec   | fixed in 0b53be1 |

Round 2 has not run. The developer asked for every finding to be fixed in one go, so the fixes did not go through /build and /test steps. Tests after the fixes: 270 Vitest and 39 browser tests pass, `npm run check` is clean.

### Round 2

Date: 2026-12-06. Commit: c89b8e1. Reviewed only the changes since round 1 (1526dd5).

| Review   | Result                                                                              |
| -------- | ----------------------------------------------------------------------------------- |
| Spec     | ran                                                                                 |
| Bug      | ran (the first run looked at the wrong range, so it was run again on 1526dd5..HEAD) |
| Security | ran by reading the changed code, not by a separate agent                            |

No findings in this round.

Round 2 is not closed yet: /review-changes still has to show the developer the fix diff. Tests after the fixes: 277 Vitest and 39 browser tests pass, `npm run check` is clean.
