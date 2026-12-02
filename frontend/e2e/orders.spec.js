import { expect, test } from "@playwright/test";

const READER = { email: "reader@foliofind.example", password: "FolioFind123!" };
const ADMIN = { email: "admin@example.com", password: "admin123" };

async function signIn(page, { email, password }) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await expect(page).toHaveURL(/\/reading-room$/);
}

async function signOut(page) {
  await page.getByRole("button", { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function openFirstAvailableCopy(page) {
  await page.goto("/shop");
  const firstCopy = page.locator('a[aria-label^="View "]').first();
  await expect(firstCopy).toBeVisible();
  await firstCopy.click();
  await expect(page.getByRole("button", { name: /buy this copy/i })).toBeVisible();
}

async function placeOrder(page) {
  await page.getByRole("button", { name: /buy this copy/i }).click();
  await page.getByLabel("Address", { exact: true }).fill("12 Shelf Street");
  await page.getByLabel("City", { exact: true }).fill("Lahore");
  await page.getByLabel("Postal code", { exact: true }).fill("54000");
  await page.getByLabel("Country", { exact: true }).fill("Pakistan");
  await page.getByRole("button", { name: /place order/i }).click();
  await expect(page).toHaveURL(/\/orders$/);
}

test("reader buys a copy and the seller moves it through payment and fulfilment", async ({
  page
}) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await signIn(page, READER);
  await openFirstAvailableCopy(page);
  const title = (await page.locator("h1").first().innerText()).trim();
  await placeOrder(page);

  await expect(page.getByText(title).first()).toBeVisible();
  await expect(
    page.getByText("pending", { exact: true }).first()
  ).toBeVisible();

  await signOut(page);
  await signIn(page, ADMIN);
  await page.goto("/orders");
  await page.getByRole("button", { name: /^sales$/i }).click();
  const sale = page.locator("article", { hasText: title }).first();
  await expect(sale.getByText("pending", { exact: true })).toBeVisible();

  await sale.getByRole("button", { name: /mark paid/i }).click();
  await expect(sale.getByText("paid", { exact: true })).toBeVisible();

  await sale.getByRole("button", { name: /mark fulfilled/i }).click();
  await expect(sale.getByText("fulfilled", { exact: true })).toBeVisible();

  await signOut(page);
  await signIn(page, READER);
  await page.goto("/orders");
  const purchase = page.locator("article", { hasText: title }).first();
  await expect(purchase.getByText("fulfilled", { exact: true })).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test("cancelling an order returns the copy to the shop", async ({ page }) => {
  await signIn(page, READER);
  await openFirstAvailableCopy(page);
  const title = (await page.locator("h1").first().innerText()).trim();
  await placeOrder(page);

  const order = page.locator("article", { hasText: title }).first();
  await expect(order.getByText("pending", { exact: true })).toBeVisible();
  await order.getByRole("button", { name: /cancel order/i }).click();
  await expect(order.getByText("cancelled", { exact: true })).toBeVisible();

  await page.goto("/shop");
  await expect(
    page.getByRole("link", { name: `View ${title}`, exact: true })
  ).toBeVisible();
});
