// The email check in a real browser. The emailed code is replaced by a known one in the database.
import { expect, test } from "@playwright/test";
import { plantCode } from "../support/e2e-email";

// Synthetic user, new for each test.
async function signUp(page: import("@playwright/test").Page) {
  const email = `verify-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  await page.goto("/register");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("fake-verify-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email/);
  return email;
}

test("a wrong code is explained, and the right one leads to company setup", async ({ page }) => {
  const email = await signUp(page);
  await plantCode(email, "123456");

  // The step list tells the user where they are.
  await expect(page.getByRole("listitem").filter({ hasText: "Verify email" })).toHaveAttribute(
    "aria-current",
    "step",
  );
  await expect(page.getByRole("button", { name: "Verify email" })).toBeDisabled();

  await page.getByLabel("6 digit code").fill("000000");
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page.getByText("That code is not right. 4 tries left.")).toBeVisible();

  await page.getByLabel("6 digit code").fill("123456");
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page).toHaveURL(/\/company\/setup/);
  await expect(page.getByText("Step 3 of 3")).toBeVisible();
});

test("an unverified user cannot reach setup, the dashboard or the documents", async ({ page }) => {
  await signUp(page);
  for (const path of ["/company/setup", "/dashboard", "/documents"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(/\/verify-email/);
  }
});

test("a new code can be asked for, then the button waits", async ({ page }) => {
  const email = await signUp(page);
  await plantCode(email, "123456");
  await page.reload();

  await page.getByRole("button", { name: "send a new code" }).click();
  await expect(page.getByText("A new code is on its way")).toBeVisible();
  // The old code was replaced, so it is refused now.
  await page.getByLabel("6 digit code").fill("123456");
  await page.getByRole("button", { name: "Verify email" }).click();
  await expect(page.getByText(/That code is not right/)).toBeVisible();

  await expect(page.getByRole("button", { name: /send a new code in \d+s/ })).toBeDisabled();
});
