// The public front page, logged out and logged in, on the real server.
import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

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
