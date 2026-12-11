import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestGet as onPropertyRequestGet } from '../../../functions/property/[slug]';
import { onRequestGet as onSitemapRequestGet } from '../../../functions/sitemap.xml';

const BASE_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>MoneyEstate | Gurugram Real Estate</title>
    <meta name="description" content="Default MoneyEstate description" />
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;

const ENV_WITH_SUPABASE = {
  VITE_SUPABASE_URL: 'https://example.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'test-anon-key',
};

describe('functions/property/[slug].ts', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('injects dynamic title, OG meta tags, absolute og:image, and RealEstateListing JSON-LD for a published property', async () => {
    const propertyRow = {
      id: '11111111-1111-4111-8111-111111111101',
      slug: 'dlf-almeda-5bhk-sector-73',
      title: 'DLF Almeda 5 BHK Ready to Move',
      price_amount: 75000000,
      transaction_type: 'BUY' as const,
      property_type: 'RESIDENTIAL',
      sector: 'Sector 73',
      location: 'DLF Almeda, Sector 73, Southern Peripheral Road, Gurugram',
      bedrooms: 5,
      bathrooms: 4,
      area_size: 693,
      area_unit: 'sq.yd',
      description: 'Expansive 5 BHK residence in DLF Almeda.',
      images: ['/photos/dlf-almeda-1.jpg'],
      updated_at: '2026-01-10T09:00:00.000Z',
    };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([propertyRow]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const assetsFetch = vi.fn().mockResolvedValue(
      new Response(BASE_HTML, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      }),
    );

    const response = await onPropertyRequestGet({
      request: new Request('https://moneyestate.in/property/dlf-almeda-5bhk-sector-73'),
      env: {
        ...ENV_WITH_SUPABASE,
        ASSETS: { fetch: assetsFetch },
      },
      params: { slug: 'dlf-almeda-5bhk-sector-73' },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('text/html');

    const html = await response.text();
    expect(html).toContain(
      '<title>DLF Almeda 5 BHK Ready to Move — ₹7.50 Cr | MoneyEstate Gurugram</title>',
    );
    expect(html).not.toContain('<title>MoneyEstate | Gurugram Real Estate</title>');
    expect(html).toContain(
      '<meta property="og:title" content="DLF Almeda 5 BHK Ready to Move — ₹7.50 Cr | MoneyEstate Gurugram" />',
    );
    expect(html).toContain(
      '<meta property="og:description" content="DLF Almeda 5 BHK Ready to Move in DLF Almeda, Sector 73, Southern Peripheral Road, Gurugram. 693 sq.yd, ₹7.50 Cr. Verified Gurugram real estate advisory by MoneyEstate." />',
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://moneyestate.in/photos/dlf-almeda-1.jpg" />',
    );
    expect(html).toContain(
      '<link rel="canonical" href="https://moneyestate.in/property/dlf-almeda-5bhk-sector-73" />',
    );

    const ldMatch = html.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    );
    expect(ldMatch).not.toBeNull();
    const jsonLd = JSON.parse(ldMatch![1]) as Record<string, unknown>;
    expect(jsonLd['@type']).toBe('RealEstateListing');
    expect(jsonLd.name).toBe('DLF Almeda 5 BHK Ready to Move');
    expect(jsonLd.image).toBe('https://moneyestate.in/photos/dlf-almeda-1.jpg');
    expect(jsonLd.offers).toMatchObject({
      '@type': 'Offer',
      price: 75000000,
      priceCurrency: 'INR',
    });
  });

  it('preserves already-absolute og:image URLs and escapes special HTML characters', async () => {
    const propertyRow = {
      id: '11111111-1111-4111-8111-111111111102',
      slug: 'sector-45-floor',
      title: 'Sector 45 "Luxury" <3 BHK>',
      price_amount: 135000,
      transaction_type: 'RENT' as const,
      property_type: 'BUILDER_FLOOR',
      sector: 'Sector 45',
      location: 'Sector 45, Gurugram',
      bedrooms: 3,
      bathrooms: 3,
      area_size: 263,
      area_unit: 'sq.yd',
      description: 'Test </script> injection guard',
      images: ['https://cdn.moneyestate.in/img/floor.webp'],
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify([propertyRow]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    const response = await onPropertyRequestGet({
      request: new Request('https://moneyestate.in/property/sector-45-floor'),
      env: {
        ...ENV_WITH_SUPABASE,
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(new Response(BASE_HTML, { status: 200 })),
        },
      },
      params: { slug: 'sector-45-floor' },
    });

    const html = await response.text();
    expect(html).toContain(
      '<meta property="og:image" content="https://cdn.moneyestate.in/img/floor.webp" />',
    );
    expect(html).toContain('Sector 45 &quot;Luxury&quot; &lt;3 BHK&gt; — ₹1.35 Lac/mo');
    expect(html).not.toContain('Test </script>');
    expect(html).toContain('\\u003c/script>');
  });

  it('falls back to base index.html when property is not found (404 / empty result)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    const response = await onPropertyRequestGet({
      request: new Request('https://moneyestate.in/property/non-existent-slug'),
      env: {
        ...ENV_WITH_SUPABASE,
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(
            new Response(BASE_HTML, {
              status: 200,
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            }),
          ),
        },
      },
      params: { slug: 'non-existent-slug' },
    });

    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('<title>MoneyEstate | Gurugram Real Estate</title>');
    expect(html).not.toContain('application/ld+json');
  });

  it('falls back to base index.html when Supabase REST returns an error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Server Error', { status: 500 })),
    );

    const response = await onPropertyRequestGet({
      request: new Request('https://moneyestate.in/property/dlf-almeda-5bhk-sector-73'),
      env: {
        ...ENV_WITH_SUPABASE,
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(new Response(BASE_HTML, { status: 200 })),
        },
      },
      params: { slug: 'dlf-almeda-5bhk-sector-73' },
    });

    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('<title>MoneyEstate | Gurugram Real Estate</title>');
  });

  it('normalizes trailing /rest/v1/ URL and omits Authorization header for sb_publishable_ keys', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await onPropertyRequestGet({
      request: new Request('https://moneyestate.in/property/dlf-almeda-5bhk-sector-73'),
      env: {
        VITE_SUPABASE_URL: 'https://example.supabase.co/rest/v1/',
        VITE_SUPABASE_ANON_KEY: 'sb_publishable_test_key_123',
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(new Response(BASE_HTML, { status: 200 })),
        },
      },
      params: { slug: 'dlf-almeda-5bhk-sector-73' },
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toMatch(/^https:\/\/example\.supabase\.co\/rest\/v1\/properties\?/);
    expect(calledUrl).not.toContain('/rest/v1/rest/v1');
    expect(calledInit.headers).toEqual({
      apikey: 'sb_publishable_test_key_123',
    });
  });
});

describe('functions/sitemap.xml.ts', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('generates valid XML sitemap with static routes and published property URLs', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify([
            { slug: 'dlf-almeda-5bhk-sector-73', updated_at: '2026-01-10T09:00:00.000Z' },
            { slug: 'sector-45-builder-floor-3bhk', updated_at: '2026-01-12T10:30:00.000Z' },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    const response = await onSitemapRequestGet({
      request: new Request('https://moneyestate.in/sitemap.xml'),
      env: ENV_WITH_SUPABASE,
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/xml');

    const xml = await response.text();
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain('<loc>https://moneyestate.in/</loc>');
    expect(xml).toContain('<loc>https://moneyestate.in/listings</loc>');
    expect(xml).toContain('<loc>https://moneyestate.in/services</loc>');
    expect(xml).toContain('<loc>https://moneyestate.in/sell</loc>');
    expect(xml).toContain('<loc>https://moneyestate.in/contact</loc>');
    expect(xml).toContain(
      '<loc>https://moneyestate.in/property/dlf-almeda-5bhk-sector-73</loc>',
    );
    expect(xml).toContain('<lastmod>2026-01-10</lastmod>');
    expect(xml).toContain(
      '<loc>https://moneyestate.in/property/sector-45-builder-floor-3bhk</loc>',
    );
    expect(xml).toContain('</urlset>');
  });

  it('falls back to static routes when Supabase fetch rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));

    const response = await onSitemapRequestGet({
      request: new Request('https://moneyestate.in/sitemap.xml'),
      env: ENV_WITH_SUPABASE,
    });

    expect(response.status).toBe(200);
    const xml = await response.text();
    expect(xml).toContain('<loc>https://moneyestate.in/</loc>');
    expect(xml).toContain('<loc>https://moneyestate.in/listings</loc>');
    expect(xml).not.toContain('/property/');
  });

  it('normalizes trailing /rest/v1/ URL and omits Authorization header for sb_publishable_ keys', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const response = await onSitemapRequestGet({
      request: new Request('https://moneyestate.in/sitemap.xml'),
      env: {
        SUPABASE_URL: 'https://example.supabase.co/rest/v1/',
        SUPABASE_ANON_KEY: 'sb_publishable_test_key_123',
      },
    });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toMatch(/^https:\/\/example\.supabase\.co\/rest\/v1\/properties\?/);
    expect(calledUrl).not.toContain('/rest/v1/rest/v1');
    expect(calledInit.headers).toEqual({
      apikey: 'sb_publishable_test_key_123',
    });
  });
});
