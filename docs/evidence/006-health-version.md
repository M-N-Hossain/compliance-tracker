# 006 evidence and review

Test results and review findings for the spec at docs/specs/006-health-version.md. The spec
keeps the plan and a short result. This file keeps the proof.

## Evidence

Date: 2026-11-29. Commit: bac909a.

| Check                                               | Result                                                    |
| --------------------------------------------------- | --------------------------------------------------------- |
| `npm run check` (lint, format, types)               | pass                                                      |
| `npm run test:unit`                                 | pass, 118 tests in 16 files                               |
| `npm test` (all Vitest, test database)              | pass, 184 tests in 24 files                               |
| `npm run test:e2e`                                  | pass, 23 tests                                            |
| `node test/hook-test/block-destructive.test.mjs`    | pass, 64 of 64                                            |
| `npm run build`                                     | pass, but failed twice right after an e2e run (see notes) |
| `docker build --target runner` with and without arg | pass, both images built                                   |

| Criterion | Result | Evidence                                                                                                                                 |
| --------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1         | pass   | `health.db.test.ts`: "answers 200 with the up body and the running version, and is not cached"                                           |
| 2         | pass   | `health.db.test.ts`: "reports the version dev when APP_VERSION is not set"                                                               |
| 3         | pass   | `health.test.ts`: "answers 503 with the down body, is not cached, and logs only the error's name and code" (unchanged, exact body check) |
| 4         | pass   | `npm run build` output: `├ ƒ /api/health`, and `export const dynamic = "force-dynamic"` in the route                                     |
| 5         | pass   | image built with `--build-arg APP_VERSION=test123` answered `{"status":"ok","database":"up","version":"test123"}`                        |
| 6         | pass   | image built without the arg answered `{"status":"ok","database":"up","version":"dev"}`                                                   |
| 7         | pass   | `docker compose ... ps` without IMAGE_TAG: `required variable IMAGE_TAG is missing a value: set IMAGE_TAG in .env`, for app and migrate  |
| 8         | pass   | with `IMAGE_TAG=abc123`, `ps` exit 0, and a dry-run pull names `compliance-tracker:abc123` and `compliance-tracker-migrate:abc123`       |
| 9         | pass   | `health.spec.ts`: "the health check answers without a login and names its version"                                                       |
| 10        | pass   | `git diff origin/main..HEAD`: no `ci.yml`; Dockerfile hunk only at lines 95 to 98 (after last `COPY`, before `USER node`)                |

Security checklist tests: none required. The route touches no company data, so
there is no cross-tenant test, and it has no AI, R2 or role logic.

Notes:

- Criteria 7 and 8: the literal command `docker compose -f docker-compose.prod.yml config` is blocked by
  the project hook, because it can print secrets from `.env`. The proof uses `docker compose ps` and
  `pull --dry-run` instead. They interpolate the same file and give the same error message, but they are not
  the command the criterion names. The developer should run the literal command once.
- Criteria 5 and 6 ran the runner image next to the test database (host port 5433), not the full compose
  stack. They are command output, not automated tests, as the spec says.
- Criterion 4: the `ƒ` marker comes from the passing build. The route's static or dynamic mode is not
  also checked by a test.
- `npm run build` failed on the two runs that came right after an e2e run, and passed on a retry, with `SecurityFatalError: Your version of Next.js is affected by a
known security vulnerability`, and passed when retried. The failure is not caused by this slice, but see
  the finding below.

## Review

Not run yet. /review-changes adds a "### Round N" heading here for each round.
