# 006: Report the running app version in /api/health

**Status:** submitted

**Type:** slice

**Depends on:** 003 (the health check route this extends)

## Problem

After a deploy, nobody can tell which image version is actually running. The CI
deploy job needs to ask the live app "which version are you?" and compare the
answer with the tag it just deployed, so a deploy that silently kept the old
container does not count as a success. `/api/health` is already public and already
polled, but it only says whether the database is reachable.

A second gap sits in `docker-compose.prod.yml`: both images use
`${IMAGE_TAG:-latest}`, so a missing `IMAGE_TAG` quietly deploys `latest` instead
of failing.

## User stories

- As the CI deploy job, I want `GET /api/health` to include the running version,
  so that I can check the new version is live after a deploy.
- As the developer, I want a missing `IMAGE_TAG` to stop `docker compose` with a
  clear message, so that a deploy never silently runs `latest`.

## Acceptance criteria

1. Given the database is reachable and `APP_VERSION` is `test123`, when
   `GET /api/health` is called, then it answers 200 with exactly
   `{ "status": "ok", "database": "up", "version": "test123" }` and the header
   `Cache-Control: no-store`. The value is read on each request, not when the
   module loads.
2. Given the database is reachable and `APP_VERSION` is not set, when
   `GET /api/health` is called, then `version` is `"dev"`.
3. Given the database query throws, when `GET /api/health` is called, then it
   still answers 503 with exactly `{ "status": "error", "database": "down" }`,
   with no `version`. The 503 answer is unchanged from spec 003.
4. The route file has `export const dynamic = "force-dynamic"`, and the output of
   `npm run build` lists `/api/health` as dynamic, not static.
5. Given an image built with `docker build --build-arg APP_VERSION=test123` and
   run next to the database, when `GET /api/health` is called, then the body holds
   `"version": "test123"`.
6. Given an image built without the build arg, when `GET /api/health` is called,
   then the body holds `"version": "dev"`.
7. Given `IMAGE_TAG` is not set, when `docker compose -f docker-compose.prod.yml
config` runs, then it fails with the message `set IMAGE_TAG in .env`.
8. Given `IMAGE_TAG=abc123` is set, when
   `docker compose -f docker-compose.prod.yml config --images` runs, then it
   succeeds and prints both the `app` and `migrate` images tagged `abc123`.
9. Given the running app (end to end test, no login), when `GET /api/health` is
   called, then `status` is `"ok"` and `version` is a non-empty string.
10. The diff does not touch `.github/workflows/ci.yml`, and does not change the
    `deps`, `builder` or `migrate` stages of the Dockerfile. `ARG APP_VERSION=dev`
    and `ENV APP_VERSION=$APP_VERSION` sit in the `runner` stage after the last
    `COPY` and before `USER node`.

## Security checklist

- **Auth and ownership:** one route handler changes, `app/api/health/route.ts`. It
  stays public on purpose (spec 003, story 2), so it still does no login check and
  is still not in the `proxy.ts` matcher. It reads no company data.
- **Cross-tenant test:** not applicable, because the route touches no company data.
- **AI boundary:** not applicable, because the route never calls Gemini or shows
  model output.
- **R2 files:** not applicable, because the route stores and serves no files.
- **Roles:** anyone, including someone not logged in. This reverses one line of
  spec 003, which kept "version" out of the public answer. The decision is made
  here: the version is an image tag (a commit hash or release tag, never a
  secret or a host name), so showing it is acceptable. It appears only in the 200
  answer (criteria 1 and 3). The value comes from a build arg, so nothing secret
  may ever be passed as `APP_VERSION`.
- **Rate limits:** no paid call. The route still runs one `SELECT 1` per request.
  Rate limiting stays out of scope, as in spec 003.
- **Personal data:** none. Tests use no user data.

## Out of scope

- `.github/workflows/ci.yml`: passing the build arg and checking the version after
  deploy. The developer does this separately.
- Adding the version to the 503 answer, or to any other route or screen.
- Changing the `app` service healthcheck, the `deps`, `builder` or `migrate`
  stages, or the development `docker-compose.yml`.
- A `version` source other than `APP_VERSION`, such as `package.json`.
- Any change to how `IMAGE_TAG` is set on the server (the developer makes sure it is
  in the server's `.env`).

## Steps

### Step 1: The route reports the version

- Files: `app/api/health/route.ts`, `test/api-test/health.db.test.ts`,
  `test/e2e-test/health.spec.ts`
- Tests:
  - API, real test database (`health.db.test.ts`): with `APP_VERSION` stubbed to
    `test123` after the module is imported, answers 200 with the three-field body
    and `Cache-Control: no-store` (criterion 1). With `APP_VERSION` unset, `version`
    is `"dev"` (criterion 2).
  - API, existing fake `prisma` that throws (`health.test.ts`): no new test. Its
    current exact 503 body check already proves criterion 3, and it must still pass.
  - End to end (`health.spec.ts`): `status` is `"ok"` and `version` is a non-empty
    string (criterion 9).
  - Criterion 4 is command output: `npm run build` lists `/api/health` as dynamic.
- Commit: `feat: report the app version in the health check`
- Done: yes

### Step 2: The image carries the version

- Files: `Dockerfile` (runner stage only)
- Tests: command output, no automated test. Build with
  `--build-arg APP_VERSION=test123`, run it next to the test database, and call
  `/api/health`: `version` is `test123` (criterion 5). Build without the arg:
  `version` is `dev` (criterion 6). `git diff` shows the `deps`, `builder` and
  `migrate` stages untouched, and the new lines after the last `COPY` and before
  `USER node` (criterion 10).
- Commit: `feat: bake the app version into the runner image`
- Done: yes

### Step 3: A missing image tag fails loudly

- Files: `docker-compose.prod.yml`
- Tests: command output, no automated test. The command
  `docker compose -f docker-compose.prod.yml config` without `IMAGE_TAG` fails with
  `set IMAGE_TAG in .env` (criterion 7). With `IMAGE_TAG=abc123` it succeeds and
  both `app` and `migrate` images end in `abc123` (criterion 8). `git diff` does
  not touch `.github/workflows/ci.yml` (criterion 10).
- Commit: `chore: require IMAGE_TAG in the production compose file`
- Done: yes

### Step 4 (review round 1: F2 and F3)

- Files: `docs/evidence/006-health-version.md`
- Tests: none, because this step changes only evidence text. F2: criterion 7 is
  proven by the developer's own run of the literal
  `docker compose -f docker-compose.prod.yml config` command, and criterion 8 by
  the same command with `IMAGE_TAG` set. The developer pasted both outputs, and
  Step 5 records them in the evidence file. F3: the build-failure note is reworded, and points to issue #41.
- Commit: `docs: prove criteria 7 and 8 with the literal command`
- Done: yes

### Step 5 (review round 2: F9 and F10)

- Files: `docs/evidence/006-health-version.md`, `docs/specs/006-health-version.md`
- Tests: none, because this step changes only evidence and spec text. F9: the
  developer's pasted output for criteria 7 and 8 is recorded in the evidence file,
  with the commit it ran at, and Step 4's text says the output was pasted. F10:
  criterion 8 is reworded to name `config --images`, so it matches the command that
  was run.
- Commit: `docs: record the pasted output for criteria 7 and 8`
- Done: yes

## Evidence and review

Full tables and findings:
[docs/evidence/006-health-version.md](../evidence/006-health-version.md).

- Tests (commit 1832161, 2026-11-29): `npm run check`, 118 unit tests, 184 Vitest
  tests, 23 browser tests and the hook test (64 of 64) pass. All 10 criteria pass.
- Limits: no screen change, so `/ui-test` is skipped. Criteria 5 and 6 are command
  output from the runner image next to the test database. Criteria 7 and 8 were
  re-checked with `docker compose ps` in this run. The literal `config` runs are
  the developer's, recorded with their output in the evidence file, because the
  hook blocks that command for Claude. Criterion 4 relies on the build listing,
  not a test. The first `npm run build` stopped with a Next.js `SecurityFatalError`
  and the retry passed (issue #41).
- Review: 2 rounds, no blockers and no security finding. Round 1 (commit
  5d44374): 8 findings, 2 fixed in Step 4 (F2, F3), 2 sent to issues #40 and #41,
  and 4 nits declined. Round 2 (commit 03fd85e): 6 findings, 2 fixed in Step 5 (F9,
  F10: recorded output for criteria 7 and 8, and the wording of criterion 8), 2
  declined with reasons (F11, F12), and 2 nits declined. Round 2 was closed after
  the developer read the fix diff. Major F1 (deploy needs `IMAGE_TAG`)
  waits in issue #40.
