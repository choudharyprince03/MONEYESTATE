import { expect, test } from '@playwright/test';

const MOCK_API = 'http://127.0.0.1:54321';
const ADMIN_EMAIL = process.env.MOCK_ADMIN_EMAIL || 'admin@moneyestate.in';
const ADMIN_PASSWORD = process.env.MOCK_ADMIN_PASSWORD || 'MoneyEstate@2026';

test.beforeEach(async ({ request }) => {
  const res = await request.post(`${MOCK_API}/__reset`);
  expect(res.ok()).toBeTruthy();
});

test('Auth: nav links reach login/signup, customers sign up and stay out of /admin, owner reaches /admin', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Sign up' }).first().click();
  await expect(page).toHaveURL(/\/signup$/);

  // Validation
  await page.locator('#auth-name').fill('Asha Verma');
  await page.locator('#auth-email').fill('asha@example.com');
  await page.locator('#auth-password').fill('short');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('alert')).toContainText('at least 8 characters');

  // Sign up succeeds and signs the customer in
  await page.locator('#auth-password').fill('longenough1');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();

  // A customer account must not open the owner dashboard
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/$/);

  // Log out, then wrong password is rejected and the right one works
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('link', { name: 'Log in' }).first()).toBeVisible();
  await page.goto('/login');
  await page.locator('#auth-email').fill('asha@example.com');
  await page.locator('#auth-password').fill('wrongpass1');
  await page.getByRole('button', { name: 'Log in' }).last().click();
  await expect(page.getByRole('alert')).toContainText('Invalid login credentials');
  await page.locator('#auth-password').fill('longenough1');
  await page.getByRole('button', { name: 'Log in' }).last().click();
  await expect(page).toHaveURL(/\/$/);

  // Owner signing in through the public login page lands on the dashboard
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('link', { name: 'Log in' }).first()).toBeVisible();
  await page.goto('/login');
  await page.locator('#auth-email').fill(ADMIN_EMAIL);
  await page.locator('#auth-password').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).last().click();
  await expect(page).toHaveURL(/\/admin$/);
});

test('Mode: dark/light toggle switches, persists across reload and switches back', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/dark/);

  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(html).toHaveClass(/dark/);
  const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(darkBg).not.toBe('rgb(255, 255, 255)');

  await page.reload();
  await expect(html).toHaveClass(/dark/);

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(html).not.toHaveClass(/dark/);
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
    .toBe('rgb(255, 255, 255)');
});

test('Mobile menu: opens full height with every link and the auth buttons visible', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  const drawer = page.locator('#mobile-nav-drawer');
  await expect(drawer).toBeVisible();
  const box = await drawer.boundingBox();
  expect(box!.height).toBeGreaterThan(400);
  for (const name of ['Home', 'Listings', 'Sell Property', 'Services', 'Contact', 'Log in', 'Sign up']) {
    await expect(drawer.getByRole('link', { name })).toBeInViewport();
  }
});
