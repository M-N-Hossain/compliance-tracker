# 011: Delete a document

**Status:** tested

**Type:** slice

**Depends on:** none. Built on the same branch as 009 and 010 at the developer's request (an exception for this task).

## Problem

A user can upload documents but never remove one, for example a wrong file. A Delete button is added
to the document's edit form. It removes the PDF from Cloudflare R2 and the record from the database.

## Acceptance criteria

1. Given a document in edit mode, when the form is shown, then Delete is next to Save and Cancel.
   Where Cancel is not shown (a document that is not saved yet), Delete takes Cancel's place.
2. Given Delete is clicked, when nothing else happens, then nothing is deleted: the user is asked
   to confirm, and "Keep it" backs out.
3. Given the user confirms, when the server answers, then the file is gone from R2, the record is
   gone from the database, and the row disappears.
4. Given a company's document, when another company calls the route, then it gets 404 and nothing
   is removed.
5. Given the file cannot be deleted from R2, when the user confirms, then the record is kept, the
   user sees why, and trying again works.
6. Given the document has a request waiting for an admin, when it is deleted, then that request goes
   too. A request an admin already decided stays as a record.

## Security checklist

- **Auth and ownership:** `DELETE /api/documents/:id` reads the user from the session and finds the
  document by id and company, so another company's id looks like a missing one (404).
- **Cross-tenant test:** `test/api-test/delete-document.db.test.ts`, "answers 404 to another company".
- **AI boundary:** not applicable, because no model is called.
- **R2 files:** only the document's own key is deleted, and only if it starts with
  `company-<id>/` of the logged-in company. A record that points elsewhere is refused (500).
- **Roles:** the owning company's users only. Admins can view other companies' files but not delete them.
- **Rate limits:** not applicable, no paid call.
- **Personal data:** the file and record are removed for good, which also serves a user's wish to erase them.

## Out of scope

- Undo, or a trash bin. Deleting is final, which is why the user is asked first.
- Deleting several documents at once.
- Removing R2 files of documents that were deleted before this existed.

## Evidence and review

- **Tests (2026-12-06):** `npm run check`, all Vitest (252) and browser (33) pass. 9 new route tests
  and 3 new browser tests cover the six criteria.
- **Limits:** the browser tests answer the delete call themselves, because the app's server cannot
  reach R2 in tests. The real route is proven against a fake R2, not the real bucket, so no file was
  deleted from Cloudflare by a test. If R2 succeeds and the database step then fails, the user sees
  an error and a retry finishes the job. The order of the buttons was also checked in a screenshot.
- **Review (2026-12-06):** round 1 of /review-changes ran on the whole branch (specs 009 to 012 together): 21 findings, 18 fixed in 0b53be1, 3 declined, none sent to an issue. Round 2 has not run, so the status stays `tested`. Details: docs/evidence/011-delete-document.md.
- **Review round 2 (2026-12-06):** 15 findings across the four specs: 10 fixed (in d357ae7 and d2b6de8), 5 declined nits, none sent to an issue. Round 2 is not closed, so the status stays `tested`.
