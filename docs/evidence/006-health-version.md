# 006 evidence and review

Test results and review findings for the spec at docs/specs/006-health-version.md. The spec
keeps the plan and a short result. This file keeps the proof.

## Evidence

Date: 2026-11-29. Commit: 1832161. Only documents changed after bac909a, which holds the last change to code, the Dockerfile and the compose file.

| Check                                               | Result                                                    |
| --------------------------------------------------- | --------------------------------------------------------- |
| `npm run check` (lint, format, types)               | pass                                                      |
| `npm run test:unit`                                 | pass, 118 tests in 16 files                               |
| `npm test` (all Vitest, test database)              | pass, 184 tests in 24 files                               |
| `npm run test:e2e`                                  | pass, 23 tests                                            |
| `node test/hook-test/block-destructive.test.mjs`    | pass, 64 of 64                                            |
| `npm run build`                                     | pass on the second run, the first run stopped (see notes) |
| `docker build --target runner` with and without arg | pass, both images built                                   |

| Criterion | Result | Evidence                                                                                                                                                                       |
| --------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1         | pass   | `health.db.test.ts`: "answers 200 with the up body and the running version, and is not cached"                                                                                 |
| 2         | pass   | `health.db.test.ts`: "reports the version dev when APP_VERSION is not set"                                                                                                     |
| 3         | pass   | `health.test.ts`: "answers 503 with the down body, is not cached, and logs only the error's name and code" (unchanged, exact body check)                                       |
| 4         | pass   | `npm run build` output: `├ ƒ /api/health`, and `export const dynamic = "force-dynamic"` in the route                                                                           |
| 5         | pass   | image built with `--build-arg APP_VERSION=test123` answered `{"status":"ok","database":"up","version":"test123"}`                                                              |
| 6         | pass   | image built without the arg answered `{"status":"ok","database":"up","version":"dev"}`                                                                                         |
| 7         | pass   | `ps` without IMAGE_TAG: `required variable IMAGE_TAG is missing a value: set IMAGE_TAG in .env`, for app and migrate; the developer's literal run printed the same (see notes) |
| 8         | pass   | `ps` with `IMAGE_TAG=abc123` exits 0; the developer's `config --images` run printed `...compliance-tracker-migrate:abc123` and `...compliance-tracker:abc123`                  |
| 9         | pass   | `health.spec.ts`: "the health check answers without a login and names its version"                                                                                             |
| 10        | pass   | `git diff origin/main..HEAD`: no `ci.yml`; Dockerfile hunk only at lines 95 to 98 (after last `COPY`, before `USER node`)                                                      |

Security checklist tests: none required. The route touches no company data, so
there is no cross-tenant test, and it has no AI, R2 or role logic.

Notes:

- Criteria 7 and 8: the project hook blocks the `config` command for Claude, because it can print
  secrets from `.env`. The developer ran it in their own terminal on 2026-11-29, on branch
  `feat/006-health-version` at commit 35146d6 (review finding F2, Step 4), not during this run.
  `docker-compose.prod.yml` has not changed since commit bac909a, and this run repeated the `ps` check
  with the same results. Criterion 8 used `config --images`, which prints only image names. The
  developer's pasted output (round 2, F9):

  ```text
  PS> docker compose -f docker-compose.prod.yml config
  error while interpolating services.app.image: required variable IMAGE_TAG is missing a value: set IMAGE_TAG in .env
  error while interpolating services.migrate.image: required variable IMAGE_TAG is missing a value: set IMAGE_TAG in .env

  PS> $env:IMAGE_TAG="abc123"; docker compose -f docker-compose.prod.yml config --images; Remove-Item Env:IMAGE_TAG
  ghcr.io/m-n-hossain/compliance-tracker-migrate:abc123
  ghcr.io/m-n-hossain/compliance-tracker:abc123
  ```

- Criteria 5 and 6 ran the runner image next to the test database (host port 5433), not the full compose
  stack. They are command output, not automated tests, as the spec says.
- Criterion 4: the `ƒ` marker comes from the passing build. The route's static or dynamic mode is not
  also checked by a test.
- `npm run build` stopped on its first run in this run, with
  `SecurityFatalError: Your version of Next.js is affected by a known security vulnerability`, after it had
  printed the route list. The second run passed. The same happened in the earlier test run. This slice did
  not cause it. It is tracked in issue #41.

## Review

### Round 1

Date: 2026-11-29. Commit: 5d44374.

| Review   | Result                                        |
| -------- | --------------------------------------------- |
| Spec     | ran (review-code subagent)                    |
| Bug      | ran (`/code-review medium`, base origin/main) |
| Security | ran (`/security-review`), no finding          |

| #   | Severity | File and line                               | Finding                                                                                                                                                                              | Source    | Decision        |
| --- | -------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | --------------- |
| F1  | major    | `docker-compose.prod.yml:18`                | `IMAGE_TAG` is now required. If the server `.env` or the deploy step does not set it, `docker compose up` aborts and neither `migrate` nor `app` is updated                          | Bug       | issue #40       |
| F2  | minor    | `docs/specs/006-health-version.md:3`        | Status is tested and criteria 7 and 8 read pass, but the literal `docker compose ... config` command was never run (the hook blocks it); `ps` and `pull --dry-run` were used instead | Spec, Bug | fixed in Step 4 |
| F3  | minor    | `docs/evidence/006-health-version.md:46-48` | The build-failure note repeats "passed when retried" and points to a "finding below" that did not exist. The Next.js `SecurityFatalError` is tracked nowhere                         | Spec, Bug | fixed in Step 4 |
| F4  | minor    | `package.json:39`                           | `npm run build` stopped twice with `SecurityFatalError: Your version of Next.js is affected by a known security vulnerability` (next 16.4.3). It could show up in the CI image build | Spec      | issue #41       |
| F5  | nit      | `Dockerfile:97`                             | `ci.yml` does not pass `--build-arg APP_VERSION` yet, so every CI image reports `dev` until the developer adds it (out of scope here)                                                | Bug       | declined: nit   |
| F6  | nit      | `test/api-test/health.db.test.ts:21`        | No test for an empty `APP_VERSION`, which `--build-arg APP_VERSION=` produces. The route handles it with `\|\|`                                                                      | Spec      | declined: nit   |
| F7  | nit      | `docs/specs/006-health-version.md:135`      | The spec names bac909a as the tested commit, but the evidence file came in 5d44374. The tested code did not change in between                                                        | Spec      | declined: nit   |
| F8  | nit      | `app/api/health/route.ts:27`                | The public answer shows whatever `APP_VERSION` holds. Nothing in code limits it to a hash or tag, so a pipeline could expose a sensitive string                                      | Bug       | declined: nit   |

### Round 2

Date: 2026-11-29. Commit: 03fd85e. Diff since round 1: `5d44374..03fd85e`, which changes only this file and the spec.

Closed: 2026-11-29, commit 583f818. The developer read the fix diff.

| Review   | Result                                                       |
| -------- | ------------------------------------------------------------ |
| Spec     | ran (review-code subagent)                                   |
| Bug      | ran (`/code-review medium`, diff since 5d44374)              |
| Security | ran (`/security-review`), no finding (the diff is docs only) |

| #   | Severity | File and line                                              | Finding                                                                                                                                                                                           | Source    | Decision                                                                                             |
| --- | -------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------- |
| F9  | major    | `docs/evidence/006-health-version.md:28-29`, spec Step 4   | The developer's runs for criteria 7 and 8 are claimed but their output is not recorded, with no commit or date. Step 4 is marked done while its text says "once the developer pastes that output" | Spec, Bug | fixed in Step 5                                                                                      |
| F10 | major    | `docs/evidence/006-health-version.md:29`, spec criterion 8 | Criterion 8 names plain `config`, but the proof is `config --images`, a different command and output                                                                                              | Spec, Bug | fixed in Step 5                                                                                      |
| F11 | minor    | `docs/evidence/006-health-version.md:66-67`                | The round 1 rows for F2 and F3 keep stale line references, and the F2 row still says `config` "was never run", which the notes now contradict                                                     | Spec      | declined: round 1 is a record as of its commit, and the Decision column already says fixed in Step 4 |
| F12 | minor    | `docs/evidence/006-health-version.md:17, 47-49`            | The build-failure counts read differently: F4 says "stopped twice", the new note describes one stop in this run                                                                                   | Spec      | declined: both counts are true, they describe different runs, and issue #41 tracks it                |
| F13 | nit      | `docs/evidence/006-health-version.md:8`                    | The header names the docs-only commit 695a082 as the tested commit, and the branch head is 03fd85e. The tested code has not changed since bac909a                                                 | Spec, Bug | declined: nit                                                                                        |
| F14 | nit      | `docs/specs/006-health-version.md:156`                     | The review line says "no blockers" but does not say that major F1 (deploy needs `IMAGE_TAG`) waits in issue #40 and should be done before the first deploy                                        | Bug       | declined: nit                                                                                        |
