// Drives the confirm flow in a real browser: real pages, real PATCH route, real test database.
// Only POST /api/documents is answered in the browser, so Gemini and R2 are never called.
import { existsSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { markEmailVerified } from "../support/e2e-email";
import { Pool } from "pg";
import { parse } from "dotenv";
import { assertTestDatabaseUrl } from "../support/database-guard";

// Far behind UTC on purpose: a date handled as local time would land one day early here.
test.use({ timezoneId: "Pacific/Honolulu" });

// This item comes from the seed data, and every checklist includes it.
const ITEM_NAME = "Record of processing activities (GDPR Article 30)";
const CARD = "Confirm the uploaded document";
const NEW_ROW = "Confirm Unnamed document";

// Answers in the shape the real upload route uses.
type Extracted = {
  certificateType: string;
  expiryDate: string | null;
  matchedTemplateId: number | null;
} | null;

// The guard runs before any connection opens, so this can only reach the test database.
const { DATABASE_URL } = parse(readFileSync(".env.test"));
assertTestDatabaseUrl(DATABASE_URL);
const pool = new Pool({ connectionString: DATABASE_URL });

// Registers a new made-up user and company, so each test starts with no documents.
async function setUpCompany(page: Page) {
  const email = `confirm-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;

  // Company setup asks Gemini on the server. Answer in the browser, so Gemini is never called.
  await page.route("**/api/company/classify", (route) =>
    route.fulfill({
      json: { category: "digital_service", categories: ["digital_service", "food_beverage"] },
    }),
  );

  await page.goto("/register");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("fake-confirm-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email/);
  await markEmailVerified(email);
  await page.goto("/company/setup");
  await expect(page).toHaveURL(/\/company\/setup/);

  await page.getByLabel("Company name").fill("Confirm Test Company");
  await page.getByLabel("What does your company do?").fill("We build software for small shops.");
  await page.getByRole("button", { name: "Suggest a business type" }).click();
  await page.getByRole("button", { name: "Save and build my checklist" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  const { rows } = await pool.query('SELECT "companyId" FROM "User" WHERE email = $1', [email]);
  return rows[0].companyId as number;
}

// Adds an empty document row, exactly what the real upload route creates.
async function createDocument(companyId: number) {
  const { rows } = await pool.query(
    'INSERT INTO "Document" ("companyId", "fileUrl") VALUES ($1, $2) RETURNING id',
    [companyId, `company-${companyId}/fake.pdf`],
  );
  return rows[0].id as number;
}

// The id of the seeded checklist item.
async function itemId() {
  const { rows } = await pool.query('SELECT id FROM "RequirementTemplate" WHERE name = $1', [
    ITEM_NAME,
  ]);
  return rows[0].id as number;
}

// Reads the document straight from the database, without going through the app.
async function storedDocument(id: number) {
  // ::text: the column has no time zone, and the pg driver would read it as this machine's
  // local time, shifting the date. As text, we see exactly what the database holds.
  const { rows } = await pool.query(
    'SELECT "extractedType", "expiryDate"::text AS "expiryDate", "requirementTemplateId" FROM "Document" WHERE id = $1',
    [id],
  );
  return rows[0];
}

// Uploads through the real form, with the response replaced by a scripted Gemini suggestion.
async function upload(page: Page, documentId: number, extracted: Extracted) {
  await page.route("**/api/documents", (route) =>
    route.fulfill({ status: 201, json: { id: documentId, extracted } }),
  );
  await page.goto("/documents");
  await page.locator('input[type="file"]').setInputFiles({
    name: "certificate.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 fake"),
  });
  await page.getByRole("button", { name: "Upload PDF" }).click();
  await expect(page.getByRole("form", { name: CARD })).toBeVisible();
}

// The form's fields, found the way a person finds them: by their labels.
function fields(page: Page, formName: string) {
  const form = page.getByRole("form", { name: formName });
  return {
    form,
    type: form.getByLabel("Certificate type"),
    // exact: otherwise "Expiry date" would also match the "No expiry date" box.
    date: form.getByLabel("Expiry date", { exact: true }),
    noExpiry: form.getByLabel("No expiry date"),
    covers: form.getByLabel("Covers"),
    // exact: otherwise "Save" would also match the "Saved" button.
    save: form.getByRole("button", { name: "Save", exact: true }),
  };
}

// The app may catch a blocked call, so check the block's log as well.
test.afterEach(() => {
  const log = "test/support/.blocked-network.log";
  const blocked = existsSync(log) ? readFileSync(log, "utf8").trim() : "";
  expect(blocked, "the app's server tried to reach the network").toBe("");
});

// Close the connection so the run can finish.
test.afterAll(() => pool.end());

test.describe("the upload card", () => {
  test("shows Gemini's suggestion in editable fields, with no date shift", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    const matchedTemplateId = await itemId();

    await upload(page, id, {
      certificateType: "Food Safety Certificate",
      expiryDate: "2027-03-31T00:00:00.000Z",
      matchedTemplateId,
    });

    const card = fields(page, CARD);
    await expect(card.type).toHaveValue("Food Safety Certificate");
    await expect(card.date).toHaveValue("2027-03-31");
    await expect(card.covers).toHaveValue(String(matchedTemplateId));
    await expect(page.getByText("Suggested by AI.")).toBeVisible();
    await expect(card.type).toBeEditable();
  });

  // A blank date must never become Covered by itself, so the box stays for the user to tick.
  test("leaves the date empty and the box unticked when Gemini found no date", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);

    await upload(page, id, {
      certificateType: "Food Safety Certificate",
      expiryDate: null,
      matchedTemplateId: await itemId(),
    });

    const card = fields(page, CARD);
    await expect(card.date).toHaveValue("");
    await expect(card.noExpiry).not.toBeChecked();
    await expect(card.save).toBeDisabled();
  });

  test("shows empty fields and a message when Gemini returned nothing", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);

    await upload(page, id, null);

    const card = fields(page, CARD);
    await expect(page.getByText("This file could not be read.")).toBeVisible();
    await expect(card.type).toHaveValue("");
    await expect(card.date).toHaveValue("");
    await expect(card.noExpiry).not.toBeChecked();
    await expect(card.covers).toHaveValue("choose");
    await expect(card.save).toBeDisabled();
  });

  // The card and the row are two views of one document, so a save in the row must end the card's
  // form. Otherwise one click on the card would replace the confirmed values with the AI's.
  test("cannot overwrite values confirmed in the row", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    await upload(page, id, {
      certificateType: "Type from the AI",
      expiryDate: "2027-03-31T00:00:00.000Z",
      matchedTemplateId: await itemId(),
    });

    const row = fields(page, NEW_ROW);
    await row.type.fill("Type the user confirmed");
    await row.date.fill("2028-01-01");
    await row.covers.selectOption({ label: ITEM_NAME });
    await row.save.click();

    await expect(page.getByText("Saved. You can edit it in the list below.")).toBeVisible();
    await expect(page.getByRole("form", { name: CARD })).toHaveCount(0);

    const stored = await storedDocument(id);
    expect(stored.extractedType).toBe("Type the user confirmed");
    expect(stored.expiryDate).toBe("2028-01-01 00:00:00");
  });

  // Saving from the card leaves one place to edit too: the row.
  test("stops being a form once it has saved", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    await upload(page, id, {
      certificateType: "Type from the AI",
      expiryDate: "2027-03-31T00:00:00.000Z",
      matchedTemplateId: await itemId(),
    });

    await fields(page, CARD).save.click();

    await expect(page.getByText("Saved. You can edit it in the list below.")).toBeVisible();
    await expect(page.getByRole("form", { name: CARD })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Edit: Confirm Type from the AI" }),
    ).toBeVisible();
    expect((await storedDocument(id)).extractedType).toBe("Type from the AI");
  });

  // Saving proves the stored value is plain text too, because the row then shows it.
  test("shows HTML in a suggestion as plain text and runs nothing", async ({ page }) => {
    const html = "<img src=x onerror=alert(1)>";
    const dialogs: string[] = [];
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.message());
      void dialog.dismiss();
    });
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);

    await upload(page, id, {
      certificateType: html,
      expiryDate: "2027-03-31T00:00:00.000Z",
      matchedTemplateId: await itemId(),
    });

    const card = fields(page, CARD);
    await expect(card.type).toHaveValue(html);
    await card.save.click();
    await expect(page.getByText(html, { exact: true })).toBeVisible();
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    expect(dialogs).toEqual([]);
  });
});

test.describe("an unconfirmed row", () => {
  test("keeps Save disabled until every question is answered", async ({ page }) => {
    const companyId = await setUpCompany(page);
    await createDocument(companyId);
    await page.goto("/documents");

    const row = fields(page, NEW_ROW);
    await expect(row.save).toBeDisabled();

    await row.type.fill("Food Safety Certificate");
    await expect(row.save).toBeDisabled();

    await row.date.fill("2027-03-31");
    await expect(row.save).toBeDisabled();

    await row.covers.selectOption({ label: ITEM_NAME });
    await expect(row.save).toBeEnabled();

    // Removing the date closes it again, and ticking the box is the other valid answer.
    await row.date.fill("");
    await expect(row.save).toBeDisabled();
    await row.noExpiry.check();
    await expect(row.save).toBeEnabled();

    // A blank type is still blank, even with spaces in it.
    await row.type.fill("   ");
    await expect(row.save).toBeDisabled();
  });

  // The suggestion only ever lived in the browser, so a reload loses it and saves nothing.
  test("shows no AI value after a reload before confirming", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    await upload(page, id, {
      certificateType: "Food Safety Certificate",
      expiryDate: "2027-03-31T00:00:00.000Z",
      matchedTemplateId: await itemId(),
    });

    await page.reload();

    const row = fields(page, NEW_ROW);
    await expect(page.getByText("Not confirmed yet")).toBeVisible();
    await expect(row.type).toHaveValue("");
    await expect(row.date).toHaveValue("");
    await expect(row.covers).toHaveValue("choose");
    await expect(page.getByRole("link", { name: "View PDF" })).toBeVisible();
    await expect(page.getByRole("form", { name: CARD })).toHaveCount(0);

    const stored = await storedDocument(id);
    expect(stored.extractedType).toBeNull();
    expect(stored.expiryDate).toBeNull();
  });

  // An empty type used to mean the AI failed. Now it only means nobody has confirmed it.
  test("no longer says the AI could not read the file", async ({ page }) => {
    const companyId = await setUpCompany(page);
    await createDocument(companyId);

    await page.goto("/documents");

    await expect(page.getByText("Unnamed document")).toBeVisible();
    await expect(page.getByText("The AI could not read this file")).toHaveCount(0);
  });
});

test.describe("confirming and editing", () => {
  // The only test that sends the form's real request to the real route.
  test("saves the values the user typed, then closes the row", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    await page.goto("/documents");

    const row = fields(page, NEW_ROW);
    await row.type.fill("Food Safety Certificate");
    await row.date.fill("2027-03-31");
    await row.covers.selectOption({ label: ITEM_NAME });
    await row.save.click();

    await expect(page.getByText(`Covers: ${ITEM_NAME}`)).toBeVisible();
    await expect(page.getByText("Expires 31 Mar 2027")).toBeVisible();
    await expect(page.getByRole("form")).toHaveCount(0);

    const stored = await storedDocument(id);
    expect(stored.extractedType).toBe("Food Safety Certificate");
    expect(stored.expiryDate).toBe("2027-03-31 00:00:00");
    expect(stored.requirementTemplateId).toBe(await itemId());
  });

  // "Not on my checklist" must still reach the admins, under the name the user confirmed.
  test("sends 'Not on my checklist' to the admins for review", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    await page.goto("/documents");

    const row = fields(page, NEW_ROW);
    await row.type.fill("Unusual Permit");
    await row.noExpiry.check();
    await row.covers.selectOption({ label: "Not on my checklist" });
    await row.save.click();

    await expect(page.getByText("Waiting for admin review")).toBeVisible();

    const { rows } = await pool.query(
      'SELECT name, status FROM "PendingRequirement" WHERE "documentId" = $1',
      [id],
    );
    expect(rows).toEqual([{ name: "Unusual Permit", status: "PENDING_REVIEW" }]);
  });

  test("opens with Edit, and Cancel throws away the change", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    await pool.query(
      'UPDATE "Document" SET "extractedType" = $1, "requirementTemplateId" = $2 WHERE id = $3',
      ["Saved Certificate", await itemId(), id],
    );
    await page.goto("/documents");

    const formName = "Confirm Saved Certificate";
    const editButton = page.getByRole("button", { name: `Edit: ${formName}` });
    const row = fields(page, formName);

    // Closed at first: the values are text, and there is no form.
    await expect(row.form).toHaveCount(0);

    await editButton.click();
    await row.type.fill("Abandoned change");

    await row.form.getByRole("button", { name: "Cancel" }).click();
    await expect(row.form).toHaveCount(0);

    await editButton.click();
    await expect(row.type).toHaveValue("Saved Certificate");
    expect((await storedDocument(id)).extractedType).toBe("Saved Certificate");
  });

  test("saves an edit and closes the row with the new value", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    await pool.query(
      'UPDATE "Document" SET "extractedType" = $1, "requirementTemplateId" = $2 WHERE id = $3',
      ["Food Safty", await itemId(), id],
    );
    await page.goto("/documents");

    await page.getByRole("button", { name: "Edit: Confirm Food Safty" }).click();
    const row = fields(page, "Confirm Food Safty");
    await row.type.fill("Food Safety");
    await row.save.click();

    await expect(page.getByRole("button", { name: "Edit: Confirm Food Safety" })).toBeVisible();
    await expect(page.getByRole("form")).toHaveCount(0);
    expect((await storedDocument(id)).extractedType).toBe("Food Safety");
  });
});

test.describe("deleting a document", () => {
  // The app's server cannot reach file storage in tests, so the browser answers the delete call
  // itself and removes the row the way the real route does. The real route has its own tests.
  async function answerDelete(page: Page, id: number) {
    const calls: string[] = [];
    await page.route(`**/api/documents/${id}`, async (route) => {
      if (route.request().method() !== "DELETE") return route.continue();
      calls.push("DELETE");
      await pool.query('DELETE FROM "Document" WHERE id = $1', [id]);
      await route.fulfill({ json: { ok: true } });
    });
    return calls;
  }

  const rowExists = async (id: number) =>
    (await pool.query('SELECT 1 FROM "Document" WHERE id = $1', [id])).rowCount === 1;

  test("a new document offers Delete where Cancel would be, and asks before deleting", async ({
    page,
  }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    const calls = await answerDelete(page, id);
    await page.goto("/documents");

    const row = fields(page, NEW_ROW);
    // Nothing is saved yet, so there is no Cancel, and Delete sits right after Save.
    await expect(row.form.getByRole("button")).toHaveText(["Save", "Delete"]);

    await row.form.getByRole("button", { name: "Delete" }).click();
    await expect(
      page.getByText("Delete this document and its PDF? This cannot be undone."),
    ).toBeVisible();

    // "Keep it" backs out, and nothing is sent.
    await page.getByRole("button", { name: "Keep it" }).click();
    await expect(page.getByText("This cannot be undone.")).toHaveCount(0);
    expect(calls).toHaveLength(0);
    expect(await rowExists(id)).toBe(true);

    await row.form.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Yes, delete" }).click();

    await expect(page.getByText("No documents uploaded yet.")).toBeVisible();
    expect(calls).toHaveLength(1);
    expect(await rowExists(id)).toBe(false);
  });

  test("a saved document in edit mode shows Save, Cancel and Delete, in that order", async ({
    page,
  }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    await pool.query(
      'UPDATE "Document" SET "extractedType" = $2, "requirementTemplateId" = $3 WHERE id = $1',
      [id, "Saved Certificate", await itemId()],
    );
    const calls = await answerDelete(page, id);
    await page.goto("/documents");

    await page.getByRole("button", { name: "Edit: Confirm Saved Certificate" }).click();
    const row = fields(page, "Confirm Saved Certificate");
    await expect(row.form.getByRole("button")).toHaveText(["Saved", "Cancel", "Delete"]);

    await row.form.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Yes, delete" }).click();

    await expect(page.getByText("Saved Certificate")).toHaveCount(0);
    expect(calls).toHaveLength(1);
    expect(await rowExists(id)).toBe(false);
  });

  test("a failed delete shows the server's reason and leaves the document", async ({ page }) => {
    const companyId = await setUpCompany(page);
    const id = await createDocument(companyId);
    await page.route(`**/api/documents/${id}`, (route) =>
      route.request().method() === "DELETE"
        ? route.fulfill({
            status: 502,
            json: { error: "Could not delete the file. Nothing was removed, please try again." },
          })
        : route.continue(),
    );
    await page.goto("/documents");

    const row = fields(page, NEW_ROW);
    await row.form.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Yes, delete" }).click();

    await expect(page.getByText("Could not delete the file. Nothing was removed")).toBeVisible();
    await expect(row.form.getByRole("button", { name: "Delete" })).toBeEnabled();
    expect(await rowExists(id)).toBe(true);
  });
});

test.describe("the documents filter chips", () => {
  test("show the counts and narrow the list", async ({ page }) => {
    const companyId = await setUpCompany(page);
    // One document nobody has confirmed, and one confirmed with a date far away.
    await createDocument(companyId);
    const confirmed = await createDocument(companyId);
    await pool.query(
      'UPDATE "Document" SET "extractedType" = $2, "requirementTemplateId" = $3, "expiryDate" = $4 WHERE id = $1',
      [confirmed, "Far Away Certificate", await itemId(), "2099-01-01"],
    );
    await page.goto("/documents");

    const chips = page.getByRole("navigation", { name: "Filter documents" });
    await expect(chips.getByRole("link", { name: "All 2" })).toBeVisible();
    await expect(chips.getByRole("link", { name: "Not confirmed 1" })).toBeVisible();
    await expect(chips.getByRole("link", { name: "Expiring or expired 0" })).toBeVisible();

    await chips.getByRole("link", { name: "Not confirmed 1" }).click();
    await expect(page.getByText("Not confirmed yet")).toBeVisible();
    await expect(page.getByText("Far Away Certificate")).toHaveCount(0);

    await chips.getByRole("link", { name: "Expiring or expired 0" }).click();
    await expect(page.getByText("No documents match this filter.")).toBeVisible();
  });
});

// A date some days from today, as the plain text the database column takes.
function dayFromToday(days: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// A confirmed document on one of the company's own checklist items, with a given expiry date.
async function confirmedDocument(
  companyId: number,
  type: string,
  itemIndex: number,
  expiry: string | null,
) {
  const { rows } = await pool.query(
    `SELECT t.id FROM "RequirementTemplate" t JOIN "Company" c ON c.category = t.category
     WHERE c.id = $1 AND t."retiredAt" IS NULL ORDER BY t.id LIMIT 1 OFFSET $2`,
    [companyId, itemIndex],
  );
  await pool.query(
    'INSERT INTO "Document" ("companyId","fileUrl","extractedType","requirementTemplateId","expiryDate") VALUES ($1,$2,$3,$4,$5)',
    [companyId, `company-${companyId}/${type}.pdf`, type, rows[0].id, expiry],
  );
}

test.describe("the expiring filter and the deadline pills", () => {
  test("list expiring and expired documents, and mark each row", async ({ page }) => {
    const companyId = await setUpCompany(page);
    await confirmedDocument(companyId, "Soon Certificate", 0, dayFromToday(10));
    await confirmedDocument(companyId, "Old Certificate", 1, dayFromToday(-5));
    await confirmedDocument(companyId, "Distant Certificate", 2, "2099-01-01");
    await page.goto("/documents");

    const chips = page.getByRole("navigation", { name: "Filter documents" });
    await expect(chips.getByRole("link", { name: "Expiring or expired 2" })).toBeVisible();

    // Each row carries a pill that says what its date means.
    const row = (name: string) => page.getByRole("listitem").filter({ hasText: name });
    await expect(row("Soon Certificate").getByText("Expiring soon")).toBeVisible();
    await expect(row("Old Certificate").getByText("Expired", { exact: true })).toBeVisible();
    await expect(row("Distant Certificate").getByText("Valid")).toBeVisible();

    await chips.getByRole("link", { name: "Expiring or expired 2" }).click();
    await expect(page.getByText("Soon Certificate")).toBeVisible();
    await expect(page.getByText("Old Certificate")).toBeVisible();
    await expect(page.getByText("Distant Certificate")).toHaveCount(0);
  });
});

test.describe("the redesigned header, dashboard and edit buttons", () => {
  test("the header is brand green and marks the current page", async ({ page }) => {
    await setUpCompany(page);
    const header = page.getByRole("banner");
    await expect(header).toHaveCSS("background-color", "rgb(11, 93, 87)");
    await expect(header.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("the dashboard shows the progress bar and the most urgent items first", async ({ page }) => {
    const companyId = await setUpCompany(page);
    // The first checklist item is expired, so it must lead the attention list.
    await confirmedDocument(companyId, "Expired Thing", 0, dayFromToday(-3));
    await page.goto("/dashboard");

    const bar = page.getByRole("progressbar", { name: "Checklist covered" });
    await expect(bar).toHaveAttribute("aria-valuenow", "0");
    await expect(page.getByText("Checklist covered").first()).toBeVisible();

    const attention = page.locator("section", {
      has: page.getByRole("heading", { name: "Needs your attention" }),
    });
    const items = attention.getByRole("listitem");
    await expect(items).toHaveCount(3);
    await expect(items.first()).toContainText("Expired");
    // The full checklist below still lists everything.
    await expect(page.getByRole("heading", { name: "Your compliance checklist" })).toBeVisible();
  });

  test("Save, Cancel and Delete are 32px tall", async ({ page }) => {
    const companyId = await setUpCompany(page);
    await confirmedDocument(companyId, "Slim Certificate", 0, null);
    await page.goto("/documents");
    await page.getByRole("button", { name: "Edit: Confirm Slim Certificate" }).click();

    const form = page.getByRole("form", { name: "Confirm Slim Certificate" });
    for (const name of ["Saved", "Cancel", "Delete"]) {
      const box = await form.getByRole("button", { name }).boundingBox();
      expect(box?.height, `${name} button height`).toBeCloseTo(32, 0);
    }
  });
});

test.describe("the login page", () => {
  test("shows the split-screen look", async ({ page }) => {
    await page.goto("/login");
    await expect(
      page.getByText("Know which certificates expire, before an inspector asks."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
    // The brand panel beside the form is what makes it split-screen.
    await expect(page.locator("aside")).toHaveCSS("background-color", "rgb(11, 93, 87)");
    await expect(
      page.locator("aside").getByRole("link", { name: "Compliance Tracker" }),
    ).toBeVisible();
  });
});
