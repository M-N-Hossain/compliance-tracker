# 013: One Back click leaves the landing page, however many section links were clicked

**Status:** submitted

**Type:** slice

**Depends on:** 009 (the landing page section links), merged in PR 50

## Problem

The landing page header (and its phone menu) links to sections with plain `#section` anchors. Each
click adds a browser history entry. A user who comes from another page, such as Documents, and
clicks three section links must press Back four times to return to where they were. The more they
explore the landing page, the more clicks Back costs. Anyone who uses the landing page's nav has
this problem, and Back is the one control people expect to work.

## User stories

- As a visitor, I want one Back click to take me to the page I came from, so that exploring the
  landing page does not trap me in it.
- As a visitor, I want the address bar to show the section I am reading, so that a reload or a
  copied link opens that section.

## Acceptance criteria

1. Given a user who opened the landing page from another page, when they click three different
   section links in the header, then one Back click returns to the page they came from.
2. Given a click on a section link, when the page has scrolled, then the address bar shows that
   section (for example `/#how-it-works`) and the section is on screen.
3. Given the phone menu is open, when the user clicks a section link, then it behaves as in 1 and 2
   and the menu closes.
4. Given the "Compliance Tracker" logo link in the header, when it is clicked, then it behaves as in
   1 and 2 for the top of the page.
5. Given a link with a modifier key (Ctrl or Cmd click) or a middle click, when it is used, then the
   browser opens it as it normally would, in a new tab, and this page is not scrolled.
6. Given the landing page is opened by a URL that has a section, such as `/#stages`, when it loads,
   then it scrolls to that section, as it does today.
7. Given a user who used a section link, when they press Tab, then focus continues from that
   section, not from the top of the page. Native anchor links do this, and a script that replaces
   the click would lose it, so the sections take focus themselves.

## Security checklist

- **Auth and ownership:** Not applicable, because no route, server action or data changes. The
  change is in two client components and the links they draw.
- **Cross-tenant test:** Not applicable, because no company data is read or written.
- **AI boundary:** Not applicable, because no model output is saved or shown.
- **R2 files:** Not applicable, because no files are stored or served.
- **Roles:** Not applicable. The landing page is public, and the change works the same for
  everyone.
- **Rate limits:** Not applicable, because nothing here makes a paid call.
- **Personal data:** Not applicable, because no personal data is touched. The section ids come from
  the fixed list in `utils/landing.ts`, never from user input, and nothing is put in the address
  except those ids.

## Out of scope

- Other pages' links, since the landing nav is the only place that uses `#section` anchors
  (confirmed by the developer).
- The section ids, labels or order.
- Where the page is scrolled when the user comes Back to the landing page from another page.
- A "back to top" button.

## Steps

### Step 1: Decide when a click may be taken over

- Files: `utils/landing.ts`, `test/util-test/landing.test.ts`
- Tests: unit, in `landing.test.ts`: a plain left click is taken over, and a Ctrl, Cmd, Shift or
  Alt click, a middle click or an already handled click is not (criterion 5)
- Commit: `feat: tell a plain section link click from one the browser should handle`
- Done: yes

### Step 2: Section links that replace the history entry and keep focus

- Files: `components/landing/sectionLink.tsx` (new), `components/landing/landingHeader.tsx`,
  `components/landing/mobileMenu.tsx`, and a focus target (`tabIndex={-1}` with no outline) on the
  six elements the links point to: `app/page.tsx` (`top`), `certificateStages.tsx`,
  `folderVsChecklist.tsx`, `whoItHelps.tsx`, `howItWorks.tsx`, `aiControl.tsx`
- Tests: none new in this step. The existing landing browser and unit tests must still pass, and
  step 3 proves the criteria
- Commit: `fix: section links replace the history entry instead of adding one`
- Done: yes

### Step 3: Prove it in the browser

- Files: `test/e2e-test/landing.spec.ts`
- Tests: browser, each on a page reached from another page, so Back has somewhere to go:
  - three header clicks, then one Back returns to the other page (criterion 1)
  - the URL shows the section and it is on screen (criterion 2)
  - the phone menu: the same, and the menu closes (criterion 3)
  - the logo link goes to the top the same way (criterion 4)
  - `/#stages` opened directly scrolls to it (criterion 6)
  - after a click, Tab moves to the next control inside that section, not the top of the page
    (criterion 7)
- Commit: `test: one Back click leaves the landing page after section links`
- Done: yes

### Step 4 (review F2: criterion 5 had no browser test on the real link)

- Files: `test/e2e-test/landing.spec.ts`
- Tests: browser: a Ctrl+click and a middle click on a header link leave this page's URL and
  scroll position as they were, and the browser opens the link in a new page (criterion 5)
- Commit: `test: a Ctrl or middle click on a section link leaves this page alone`
- Done: yes

### Step 5 (/test: criterion 3 did not check that the section is on screen)

- Files: `test/e2e-test/landing.spec.ts`
- Tests: browser: after a click in the phone menu, the section is on screen (criterion 3)
- Commit: `test: a phone menu click brings its section on screen`
- Done: yes

### Criteria to steps

| Criterion | Step |
| --------- | ---- |
| 1         | 3    |
| 2         | 3    |
| 3         | 3, 5 |
| 4         | 3    |
| 5         | 1, 4 |
| 6         | 3    |
| 7         | 3    |

## Evidence and review

- **Tests (2026-12-07, commit 752b4b1):** all 166 unit, 281 Vitest, 46 browser and 64 hook tests
  pass, and the type check is clean. All 7 criteria pass. In the browser (commit b296a90), 6 pass,
  0 fail and 1 is not run.
- **Limits:** `npm run check` failed on this machine, only on an untracked local file under
  `.github/modernize/`. Cmd click is proven only for the decision function. Criteria 2 and 6 also
  passed on the old links, so they only guard against a regression. In the browser, middle and Cmd
  click were not run, and Back was sent by script, not the button. The developer accepted the failed
  check and the clicks not run on 2026-12-07.
- **Review:** 2 rounds, 16 findings: 1 fixed (F2, Step 4), 4 sent to issues (#51, #52, #53),
  11 declined. Round 2 ran on 2026-12-07 (commit 30465c1).
- Details: docs/evidence/013-landing-nav-history.md.
