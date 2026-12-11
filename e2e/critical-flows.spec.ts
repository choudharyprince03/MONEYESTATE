import { expect, test, type Page } from '@playwright/test';

const MOCK_API = 'http://127.0.0.1:54321';
const ADMIN_EMAIL = process.env.MOCK_ADMIN_EMAIL || 'admin@moneyestate.in';
const ADMIN_PASSWORD = process.env.MOCK_ADMIN_PASSWORD || 'MoneyEstate@2026';

// Valid 1x1 transparent PNG
const SAMPLE_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function loginAsAdmin(page: Page) {
  await page.goto('/admin/login');
  await page.locator('#admin-email').fill(ADMIN_EMAIL);
  await page.locator('#admin-password').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole('heading', { name: 'MoneyEstate Admin' }),
  ).toBeVisible();
}

test.beforeEach(async ({ request }) => {
  const res = await request.post(`${MOCK_API}/__reset`);
  expect(res.ok()).toBeTruthy();
});

test('Flow (a): visitor discovers property, submits inquiry, and admin verifies lead in CRM', async ({
  page,
}) => {
  await page.goto('/');

  // Quick search on Home for Buy + Sector 73
  await page.locator('#hero-tx').selectOption('BUY');
  await page.locator('#hero-sector').selectOption('Sector 73');
  await page.getByRole('button', { name: 'Search', exact: true }).click();

  await expect(page).toHaveURL(/\/listings/);
  const propertyLink = page.getByRole('link', {
    name: /DLF Almeda 5 BHK Ready to Move/i,
  }).first();
  await expect(propertyLink).toBeVisible();
  await propertyLink.click();

  await expect(page).toHaveURL(/\/property\/dlf-almeda-5bhk-sector-73$/);
  await expect(
    page.getByRole('heading', { name: 'DLF Almeda 5 BHK Ready to Move' }),
  ).toBeVisible();

  // Submit property inquiry form
  await page.locator('#lead_name_PROPERTY_PAGE').fill('Ananya Verma');
  await page.locator('#lead_phone_PROPERTY_PAGE').fill('9811223344');
  await page
    .locator('#lead_message_PROPERTY_PAGE')
    .fill('Interested in viewing DLF Almeda this weekend.');
  await page.getByRole('button', { name: 'Send Property Inquiry' }).click();

  await expect(page.getByText('Inquiry Received')).toBeVisible();
  await expect(page.getByText(/Thank you, Ananya Verma/i)).toBeVisible();

  // Admin logs in and verifies the lead in Leads tab
  await loginAsAdmin(page);
  await page.getByRole('button', { name: /Leads \(/i }).click();

  await expect(
    page.getByRole('heading', { name: 'Ananya Verma' }),
  ).toBeVisible();
  await expect(page.getByText('9811223344')).toBeVisible();
  await expect(page.getByText('PROPERTY PAGE').first()).toBeVisible();
  await expect(
    page.getByText('Property: DLF Almeda 5 BHK Ready to Move').first(),
  ).toBeVisible();
});

test('Flow (b): admin uploads photo, publishes property, verifies publicly, then unpublishes', async ({
  page,
}) => {
  await loginAsAdmin(page);

  await page.getByRole('button', { name: 'Add Property' }).click();
  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();

  // Upload PNG buffer via file input -> verifies client compression + storage upload + preview
  const fileInput = modal.locator('input[type="file"]');
  await fileInput.setInputFiles({
    name: 'sector-50-villa.png',
    mimeType: 'image/png',
    buffer: SAMPLE_PNG_BUFFER,
  });
  await expect(modal.locator('img[alt="Property upload 1"]')).toBeVisible({
    timeout: 15_000,
  });

  const title = 'E2E Luxury Villa Sector 50';
  await modal.locator('#prop-title').fill(title);
  await modal.locator('#prop-price').fill('45000000');
  await modal.locator('#prop-sector').fill('Sector 50');
  await modal
    .locator('#prop-location')
    .fill('Nirvana Country, Sector 50, Gurugram');
  await modal.locator('#prop-area').fill('500');
  await modal
    .locator('#prop-desc')
    .fill('Spacious 4 BHK independent villa with private garden and stilt parking.');

  const expectedSlug = await modal.locator('#prop-slug').inputValue();
  expect(expectedSlug).toBe('e2e-luxury-villa-sector-50-sector-50');

  await modal.getByRole('button', { name: 'Publish Property' }).click();
  await expect(modal).toBeHidden({ timeout: 10_000 });

  const adminCard = page.locator('article', { hasText: title });
  await expect(adminCard).toBeVisible();
  await expect(adminCard.getByText('PUBLISHED', { exact: true })).toBeVisible();

  // Verify visible on public /listings and /property/<slug>
  await page.goto('/listings');
  await expect(page.getByText(title)).toBeVisible();

  await page.goto(`/property/${expectedSlug}`);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();

  // Return to /admin and Unpublish
  await page.goto('/admin');
  const cardToUnpublish = page.locator('article', { hasText: title });
  await expect(cardToUnpublish).toBeVisible();
  await cardToUnpublish.getByRole('button', { name: 'Unpublish' }).click();
  await expect(cardToUnpublish.getByText('DRAFT', { exact: true })).toBeVisible();

  // Verify removed from public /listings and /property/<slug>
  await page.goto('/listings');
  await expect(page.getByText(title)).toHaveCount(0);

  await page.goto(`/property/${expectedSlug}`);
  await expect(
    page.getByRole('heading', { name: 'Property Not Found' }),
  ).toBeVisible();
});

test('Flow (c): auth guard redirects logged-out user and direct REST API blocks unauthenticated access', async ({
  page,
  request,
}) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login$/);

  const anonHeaders = {
    apikey: 'local-anon-key',
    'Content-Type': 'application/json',
  };

  // 1. GET /rest/v1/leads blocked (403)
  const leadsRes = await request.get(`${MOCK_API}/rest/v1/leads`, {
    headers: anonHeaders,
  });
  expect(leadsRes.status()).toBe(403);

  // 2. GET /rest/v1/properties?status=eq.DRAFT returns []
  const draftsRes = await request.get(
    `${MOCK_API}/rest/v1/properties?status=eq.DRAFT`,
    { headers: anonHeaders },
  );
  expect(draftsRes.status()).toBe(200);
  expect(await draftsRes.json()).toEqual([]);

  // 3. POST /rest/v1/properties blocked (401/403)
  const createPropRes = await request.post(`${MOCK_API}/rest/v1/properties`, {
    headers: anonHeaders,
    data: {
      title: 'Unauthorized Property',
      slug: 'unauthorized-property',
      status: 'PUBLISHED',
      transaction_type: 'BUY',
      property_type: 'RESIDENTIAL',
      price_amount: 10000000,
      area_size: 200,
      area_unit: 'sq.yd',
      description: 'Should not be allowed without admin JWT.',
    },
  });
  expect([401, 403]).toContain(createPropRes.status());

  // 4. PATCH /rest/v1/leads blocked (401/403)
  const patchLeadRes = await request.patch(`${MOCK_API}/rest/v1/leads`, {
    headers: anonHeaders,
    data: { status: 'CLOSED' },
  });
  expect([401, 403]).toContain(patchLeadRes.status());
});

test('Flow (d): responsive layout has zero horizontal overflow and zero console/page errors across viewports', async ({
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

  const viewports = [
    { width: 360, height: 800 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ];

  const publicRoutes = [
    '/',
    '/listings',
    '/property/dlf-almeda-5bhk-sector-73',
    '/services',
    '/sell',
    '/contact',
    '/admin/login',
  ];

  for (const vp of viewports) {
    await page.setViewportSize(vp);
    for (const route of publicRoutes) {
      await page.goto(route, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Horizontal overflow on ${route} at ${vp.width}x${vp.height}`,
      ).toBeLessThanOrEqual(overflow.innerWidth);
    }
  }

  // Sign in once and check /admin across all three viewports
  await loginAsAdmin(page);
  for (const vp of viewports) {
    await page.setViewportSize(vp);
    await page.goto('/admin', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: 'MoneyEstate Admin' }),
    ).toBeVisible();
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      overflow.scrollWidth,
      `Horizontal overflow on /admin at ${vp.width}x${vp.height}`,
    ).toBeLessThanOrEqual(overflow.innerWidth);
  }

  expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual(
    [],
  );
  expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
});
