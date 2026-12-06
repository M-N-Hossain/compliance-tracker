# 009 evidence and review

Test results and review findings for the spec at docs/specs/009-ui-overhaul.md. The spec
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

| #   | Severity | File and line                                            | Finding                                                                                                                                                                                                                              | Source        | Decision                                            |
| --- | -------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | --------------------------------------------------- |
| F3  | major    | prisma/migrations/20261206170000_email_otp/migration.sql | Criterion 7: the UPDATE that marks existing users verified has no test and was never run against old data. A mistake locks every existing user out at deploy.                                                                        | Spec          | fixed in 0b53be1                                    |
| F4  | major    | lib/otp.ts:28                                            | Issuing a new code resets the try counter, so the 5 tries limit repeats every 30 seconds. An unverified account can make about 14,400 guesses a day against 1,000,000 codes, roughly 1.4% a day, to verify an email it does not own. | Bug, Security | fixed in 0b53be1                                    |
| F5  | minor    | lib/otp.ts:21                                            | The new code and its sent time are saved before the email is sent. If the provider fails, the user has no code and must wait 30 seconds, and the register route swallows the error.                                                  | Bug           | fixed in 0b53be1                                    |
| F8  | minor    | app/api/company/classify/route.ts                        | The new 403 for an unverified user on the paid classify call has no test, because the test mocks the check as always true.                                                                                                           | Spec          | fixed in 0b53be1                                    |
| F10 | minor    | lib/otp.ts:26                                            | The 30 second cooldown is a read then a write with no lock, so two simultaneous resends can both send an email.                                                                                                                      | Spec          | fixed in 0b53be1                                    |
| F13 | minor    | test/api-test/verify-email.db.test.ts                    | The concurrency test comment says one guess is right, but the guesses never include the right code, so it does not show a late right guess is refused.                                                                               | Spec          | fixed in 0b53be1                                    |
| F15 | nit      | app/api/verify-email/resend/route.ts:32                  | Every error from issueOtp, including database errors, is reported as 502 'could not send the email'.                                                                                                                                 | Bug           | fixed in 0b53be1                                    |
| F16 | nit      | lib/email.ts:32                                          | The fetch to Resend has no timeout, so a hung provider hangs sign-up and resend.                                                                                                                                                     | Bug           | fixed in 0b53be1                                    |
| F17 | nit      | app/api/register/route.ts                                | The unauthenticated route emails any address. The spec defers IP rate limiting to issue 9.                                                                                                                                           | Spec          | declined: deferred to issue 9 (no new issue opened) |
| F19 | nit      | lib/email.ts                                             | The dev email fallback prints under any NODE_ENV that is not production, not only development.                                                                                                                                       | Spec          | declined: nit                                       |
| F20 | nit      | app/(onboarding)/verify-email/VerifyEmailForm.tsx        | setWait(30) hardcodes the cooldown instead of using the constant.                                                                                                                                                                    | Spec          | fixed in 0b53be1                                    |
| F21 | nit      | app/api/company/route.ts:1382                            | A user row that no longer exists gets 403 instead of 401.                                                                                                                                                                            | Spec          | fixed in 0b53be1                                    |

Round 2 has not run. The developer asked for every finding to be fixed in one go, so the fixes did not go through /build and /test steps. Tests after the fixes: 270 Vitest and 39 browser tests pass, `npm run check` is clean.
