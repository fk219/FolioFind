import { expect, test } from "@playwright/test";

const API = "http://localhost:5055";

test("forgot password sends a link and the reset password signs in", async ({
  page,
  request
}) => {
  const email = `e2e-recovery-${Date.now()}@example.com`;
  const originalPassword = "original123";
  const newPassword = "replacement123";

  const register = await request.post(`${API}/api/auth/register`, {
    data: { email, password: originalPassword, fullName: "E2E Recovery" }
  });
  expect(register.status()).toBe(201);

  await page.goto("/login");
  await page.getByRole("link", { name: /forgot password/i }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);

  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: /send reset link/i }).click();
  await expect(
    page.getByText(/if that email belongs to an account/i)
  ).toBeVisible();

  // The API exposes the raw token only under NODE_ENV=test.
  const forgot = await request.post(`${API}/api/auth/forgot-password`, {
    data: { email }
  });
  expect(forgot.status()).toBe(202);
  const token = (await forgot.json()).devResetToken;
  expect(token).toBeTruthy();

  await page.goto(`/reset-password?token=${encodeURIComponent(token)}`);
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByLabel("Confirm password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: /set new password/i }).click();
  await expect(page.getByText(/the room is yours again/i)).toBeVisible();

  await page.getByRole("link", { name: /^sign in$/i }).click();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await expect(page).toHaveURL(/\/reading-room$/);
});

test("a verification link confirms an address", async ({ page, request }) => {
  const email = `e2e-verify-${Date.now()}@example.com`;

  const register = await request.post(`${API}/api/auth/register`, {
    data: { email, password: "password123", fullName: "E2E Verify" }
  });
  expect(register.status()).toBe(201);
  const token = (await register.json()).devVerificationToken;
  expect(token).toBeTruthy();

  await page.goto(`/verify-email?token=${encodeURIComponent(token)}`);
  await expect(page.getByText(/email verified/i).first()).toBeVisible();
  await expect(page.getByText(/the address on your account is confirmed/i)).toBeVisible();
});
