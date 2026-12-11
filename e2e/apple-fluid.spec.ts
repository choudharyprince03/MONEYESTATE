import { expect, test } from '@playwright/test';

const MOCK_API = 'http://127.0.0.1:54321';

test.beforeEach(async ({ request }) => {
  const res = await request.post(`${MOCK_API}/__reset`);
  expect(res.ok()).toBeTruthy();
});

test('Test 1: SegmentedControl on /listings updates aria-pressed and slides pill indicator', async ({
  page,
}) => {
  // SegmentedControl on /listings (All / Buy / Rent)
  await page.goto('/listings');
  const listingsGroup = page.getByRole('group').first();
  const allBtn = listingsGroup.getByRole('button', {
    name: 'All',
    exact: true,
  });
  const listingsBuyBtn = listingsGroup.getByRole('button', {
    name: 'Buy',
    exact: true,
  });
  const listingsRentBtn = listingsGroup.getByRole('button', {
    name: 'Rent',
    exact: true,
  });
  const listingsIndicator = listingsGroup
    .locator('[aria-hidden="true"]')
    .first();

  await expect(allBtn).toHaveAttribute('aria-pressed', 'true');
  const initialListingsTransform = await listingsIndicator.evaluate(
    (el) => el.style.transform,
  );

  await listingsBuyBtn.click();
  await expect(listingsBuyBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(allBtn).toHaveAttribute('aria-pressed', 'false');
  await expect
    .poll(async () => listingsIndicator.evaluate((el) => el.style.transform))
    .not.toBe(initialListingsTransform);

  await listingsRentBtn.click();
  await expect(listingsRentBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(listingsBuyBtn).toHaveAttribute('aria-pressed', 'false');
});

test('Test 2: PhotoGallery opens frosted Lightbox modal, shows counter, and closes on Escape', async ({
  page,
}) => {
  await page.goto('/property/dlf-almeda-5bhk-sector-73');

  const openGalleryBtn = page.getByRole('button', {
    name: 'Open full-screen photo gallery',
  });
  await expect(openGalleryBtn).toBeVisible();
  await openGalleryBtn.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('Test 3: RequestVisitModal opens from Schedule a Site Visit, shows drag handle, and closes on Escape without locking scroll', async ({
  page,
}) => {
  await page.goto('/property/dlf-almeda-5bhk-sector-73');

  const scheduleBtn = page.getByRole('button', {
    name: 'Schedule a Site Visit',
  });
  await expect(scheduleBtn).toBeVisible();
  await scheduleBtn.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('heading', { name: 'Schedule a Private Site Visit' }),
  ).toBeVisible();

  // Drag handle indicator is present in the sheet header
  await expect(dialog.locator('[aria-hidden="true"]').first()).toBeAttached();

  const overflowWhileOpen = await page.evaluate(
    () => document.body.style.overflow,
  );
  expect(overflowWhileOpen).toBe('hidden');

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  const overflowAfterClose = await page.evaluate(
    () => document.body.style.overflow,
  );
  expect(overflowAfterClose).not.toBe('hidden');
});

test('Test 4: Reduced motion renders /, /listings, and property detail cleanly with zero overflow at 360x800', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 360, height: 800 });

  const routes = [
    '/',
    '/listings',
    '/property/dlf-almeda-5bhk-sector-73',
  ];

  for (const route of routes) {
    await page.goto(route, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      overflow.scrollWidth,
      `Horizontal overflow on ${route} at 360x800`,
    ).toBeLessThanOrEqual(overflow.innerWidth);
  }

  expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual(
    [],
  );
  expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
});
