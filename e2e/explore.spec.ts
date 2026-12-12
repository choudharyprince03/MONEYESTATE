import { expect, test } from '@playwright/test';

const MOCK_API = 'http://127.0.0.1:54321';

test.beforeEach(async ({ request }) => {
  const res = await request.post(`${MOCK_API}/__reset`);
  expect(res.ok()).toBeTruthy();
});

test('Explore desktop: teaser CTA, presets, reality drawer, shortlist WhatsApp URL, compare, and dark mode', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  // Homepage teaser links to /explore
  const teaserCta = page.getByRole('link', { name: 'Open Flat Finder' });
  await expect(teaserCta).toBeVisible();
  await teaserCta.click();

  await expect(page).toHaveURL(/\/explore$/);
  await expect(page.getByText('12 with active units')).toBeVisible();

  // Click preset: Cyber City 20m
  await page.getByRole('button', { name: 'Cyber City 20m' }).click();
  await expect(page).toHaveURL(/preset=cyber_city_20/);

  // Scope interactions to desktop split list (aside) so hidden mobile sheet doesn't duplicate locators
  const desktopList = page.locator('aside');

  // Open first society card in Reality Drawer
  const firstCardHeading = desktopList.locator('article h3').first();
  const societyName = (await firstCardHeading.textContent())?.trim() ?? '';
  expect(societyName.length).toBeGreaterThan(2);
  await firstCardHeading.click();

  await expect(page).toHaveURL(/focus=/);
  await expect(
    desktopList.getByRole('button', { name: 'Back', exact: true }),
  ).toBeVisible();
  await expect(desktopList.getByText(/Urban Gurugram \(MCG\)/i)).toBeVisible();
  await expect(desktopList.getByText(/Indicative 2025–26 band/i)).toBeVisible();

  // Back to list
  await desktopList.getByRole('button', { name: 'Back', exact: true }).click();

  // Reset preset so all societies are visible for shortlist + compare
  await page.getByRole('button', { name: 'Reset', exact: true }).first().click();
  await expect(page.getByText('12 with active units')).toBeVisible();

  // Shortlist first society & verify ShortlistDock + WhatsApp URL generation
  const shortlistButtons = desktopList.locator(
    'article button[aria-label^="Shortlist "]',
  );
  await shortlistButtons.first().click();

  const dock = page.getByRole('region', {
    name: 'Shortlist and comparison actions',
  });
  await expect(dock).toBeVisible();
  await expect(dock.getByText('1 shortlisted')).toBeVisible();

  // Intercept window.open when clicking WhatsApp Desk
  await page.evaluate(() => {
    (window as unknown as { __openedUrls?: string[] }).__openedUrls = [];
    window.open = (url?: string | URL) => {
      if (url) {
        (window as unknown as { __openedUrls: string[] }).__openedUrls.push(
          String(url),
        );
      }
      return null;
    };
  });
  await dock.getByRole('button', { name: /WhatsApp Desk/i }).click();
  const openedUrls = await page.evaluate(
    () => (window as unknown as { __openedUrls?: string[] }).__openedUrls ?? [],
  );
  expect(openedUrls.length).toBe(1);
  expect(openedUrls[0]).toMatch(/^https:\/\/wa\.me\/91\d+\?text=/);

  // Compare two societies -> CompareDrawer opens
  const compareButtons = desktopList.locator(
    'article button[aria-label^="Compare "]',
  );
  await compareButtons.nth(0).click();
  await compareButtons.nth(1).click();
  await dock.getByRole('button', { name: /Compare \(2\)/i }).click();

  const compareDialog = page.getByRole('dialog', {
    name: 'Compare Gurgaon societies',
  });
  await expect(compareDialog).toBeVisible();
  await expect(compareDialog.getByText('Best').first()).toBeVisible();
  await compareDialog.getByRole('button', { name: 'Close compare drawer' }).click();

  // Toggle dark mode on /explore
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);

  // Alias route /gurgaon-finder redirects cleanly to /explore
  await page.goto('/gurgaon-finder');
  await expect(page).toHaveURL(/\/explore$/);
});

test('Explore mobile: 3-snap bottom sheet and integrated shortlist bar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/explore');

  const sheet = page.getByRole('region', { name: 'Gurgaon societies list' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText('42 societies')).toBeVisible();

  // Expand sheet to List view, shortlist first card, verify integrated shortlist bar
  await sheet.getByRole('button', { name: 'List', exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Map', exact: true })).toBeVisible();

  await sheet.locator('article button[aria-label^="Shortlist "]').first().click();
  await expect(sheet.getByText('1 shortlisted')).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'WhatsApp', exact: true })).toBeVisible();
});
