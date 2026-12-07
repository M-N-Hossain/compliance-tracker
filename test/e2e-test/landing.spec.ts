// The public front page, logged out and logged in, on the real server.
import { existsSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const HEADING = "From a certificate PDF to a clear answer: are we covered?";

test("a visitor sees the landing page and can get to sign-up and login", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: HEADING })).toBeVisible();
  await expect(page.getByText("To get started")).toHaveCount(0);

  await page.getByRole("link", { name: "Create an account" }).first().click();
  await expect(page).toHaveURL(/\/register$/);

  await page.goto("/");
  await page.getByRole("link", { name: "Log in" }).first().click();
  await expect(page).toHaveURL(/\/login$/);
});

test("a logged-in user gets a way to the dashboard instead", async ({ page }) => {
  // Synthetic user, new for each run.
  await page.goto("/register");
  await page.getByLabel("Email").fill(`landing-${Date.now()}@example.test`);
  await page.getByLabel("Password").fill("fake-landing-password");
  await page.getByRole("button", { name: "Create account" }).click();
  // A new user is sent to the email check first. Logged in is logged in, verified or not.
  await expect(page).toHaveURL(/\/verify-email/);

  await page.goto("/");
  const toDashboard = page.getByRole("link", { name: "Go to dashboard" });
  await expect(toDashboard.first()).toHaveAttribute("href", "/dashboard");
  await expect(page.getByRole("link", { name: "Create an account" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Log in" })).toHaveCount(0);
});

test("a business type opens by mouse and by keyboard", async ({ page }) => {
  await page.goto("/");

  const products = page.locator("details").filter({ hasText: "Physical products" });
  const certificate = products.getByText("EU declaration of conformity (CE marking)");
  await expect(certificate).toBeHidden();
  await products.locator("summary").click();
  await expect(certificate).toBeVisible();

  const data = page.locator("details").filter({ hasText: "Data collecting services" });
  const other = data.getByText("Data protection impact assessment (DPIA), where required");
  await expect(other).toBeHidden();
  await data.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(other).toBeVisible();
});

// The app may catch a blocked call, so check the block's log as well.
test.afterEach(() => {
  const log = "test/support/.blocked-network.log";
  const blocked = existsSync(log) ? readFileSync(log, "utf8").trim() : "";
  expect(blocked, "the app's server tried to reach the network").toBe("");
});

test("a header link scrolls to its section, and the phone menu closes after a click", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "How it works" })
    .click();
  await expect(page).toHaveURL(/#how-it-works$/);
  await expect(page.getByRole("heading", { name: "How it works" })).toBeInViewport();

  // On a phone the links wait behind the menu button.
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "AI" }),
  ).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: "Who it's for" }).click();
  await expect(page).toHaveURL(/#who-its-for$/);
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
});

// Back must leave the landing page in one press, however many section links were used.
// Each test opens /login first, so the history has a page to go back to.
test.describe("section links and the Back button", () => {
  const mainNav = (page: Page) => page.getByRole("navigation", { name: "Main" });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/login");
    await page.goto("/");
  });

  test("one Back click returns to the page before, after three section links", async ({ page }) => {
    for (const name of ["Stages", "Who it's for", "AI"]) {
      await mainNav(page).getByRole("link", { name, exact: true }).click();
    }
    await expect(page).toHaveURL(/#ai-control$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("a Ctrl click or a middle click opens a new page and leaves this one alone", async ({
    page,
  }) => {
    await page.evaluate(() => window.scrollTo(0, 300));
    const scrolled = await page.evaluate(() => window.scrollY);
    const link = mainNav(page).getByRole("link", { name: "How it works" });

    for (const click of [{ modifiers: ["Control" as const] }, { button: "middle" as const }]) {
      const opened = page.context().waitForEvent("page");
      await link.click(click);
      const newPage = await opened;
      // The page event fires while the new tab is still about:blank, so wait for its address.
      await newPage.waitForURL(/#how-it-works$/);
      await newPage.close();

      // Compared by value: a plain click would have scrolled the section into view and set the hash.
      expect(page.url()).not.toContain("#");
      expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    }
  });

  test("the address bar shows the section and it is on screen", async ({ page }) => {
    await mainNav(page).getByRole("link", { name: "How it works" }).click();

    await expect(page).toHaveURL(/#how-it-works$/);
    await expect(page.locator("#how-it-works")).toBeInViewport();
  });

  test("the phone menu behaves the same and closes", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/login");
    await page.goto("/");

    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("link", { name: "Who it's for" }).click();
    await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();

    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("link", { name: "AI", exact: true }).click();
    await expect(page).toHaveURL(/#ai-control$/);
    await expect(page.locator("#ai-control")).toBeInViewport();
    await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("the logo link goes to the top the same way", async ({ page }) => {
    await mainNav(page).getByRole("link", { name: "AI", exact: true }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

    await mainNav(page).getByRole("link", { name: "Compliance Tracker" }).click();
    await expect(page).toHaveURL(/#top$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);

    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("a link with a section in the address opens at that section", async ({ page }) => {
    await page.goto("/login");
    await page.goto("/#stages");

    await expect(page.locator("#stages")).toBeInViewport();
  });

  test("Tab goes on from the section after a click, not from the top of the page", async ({
    page,
  }) => {
    await mainNav(page).getByRole("link", { name: "Who it's for" }).click();
    await page.keyboard.press("Tab");

    const insideSection = await page.evaluate(
      () => document.activeElement?.closest("#who-its-for") !== null,
    );
    expect(insideSection).toBe(true);
  });
});
