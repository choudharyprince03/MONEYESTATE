interface Env {
  ASSETS: { fetch: (input: Request | URL | string) => Promise<Response> };
  VITE_SUPABASE_URL?: string;
  SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SUPABASE_ANON_KEY?: string;
}

interface PropertyRecord {
  id: string;
  slug: string;
  title: string;
  price_amount: number;
  transaction_type: 'BUY' | 'RENT';
  property_type: string;
  sector: string;
  location: string;
  bedrooms: number;
  bathrooms: number;
  area_size: number;
  area_unit: string;
  description: string;
  images: string[];
  updated_at?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInr(amount: number, transactionType: string): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr${transactionType === 'RENT' ? '/mo' : ''}`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} Lac${transactionType === 'RENT' ? '/mo' : ''}`;
  }
  return `₹${amount.toLocaleString('en-IN')}${transactionType === 'RENT' ? '/mo' : ''}`;
}

function toAbsoluteUrl(origin: string, imagePath: string | undefined): string {
  if (!imagePath) return `${origin}/photos/dlf-almeda-1.jpg`;
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  return `${origin}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
}

function buildSupabaseHeaders(supabaseKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: supabaseKey,
  };
  if (!supabaseKey.startsWith('sb_publishable_') && !supabaseKey.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${supabaseKey}`;
  }
  return headers;
}

export const onRequestGet = async (context: {
  request: Request;
  env: Env;
  params: { slug?: string };
}): Promise<Response> => {
  const { request, env, params } = context;
  const reqUrl = new URL(request.url);
  const indexRes = await env.ASSETS.fetch(new URL('/', reqUrl.origin));

  const slug = params.slug ? decodeURIComponent(params.slug).trim() : '';
  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
  const supabaseKey = (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();

  if (!slug || !supabaseUrl || !supabaseKey) {
    return indexRes;
  }

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);
    const filterCol = isUuid ? 'id' : 'slug';
    const restUrl =
      `${supabaseUrl}/rest/v1/properties` +
      `?${filterCol}=eq.${encodeURIComponent(slug)}` +
      `&status=eq.PUBLISHED` +
      `&select=id,slug,title,price_amount,transaction_type,property_type,sector,location,bedrooms,bathrooms,area_size,area_unit,description,images,updated_at` +
      `&limit=1`;

    const apiRes = await fetch(restUrl, {
      headers: buildSupabaseHeaders(supabaseKey),
    });

    if (!apiRes.ok) return indexRes;
    const rows = (await apiRes.json()) as PropertyRecord[];
    const property = rows?.[0];
    if (!property) return indexRes;

    const html = await indexRes.text();
    const priceLabel = formatInr(property.price_amount, property.transaction_type);
    const pageTitle = `${property.title} — ${priceLabel} | MoneyEstate Gurugram`;
    const metaDesc = `${property.title} in ${property.location}. ${property.area_size} ${property.area_unit}, ${priceLabel}. Verified Gurugram real estate advisory by MoneyEstate.`;
    const ogImage = toAbsoluteUrl(reqUrl.origin, property.images?.[0]);
    const canonicalUrl = `${reqUrl.origin}/property/${encodeURIComponent(property.slug)}`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: property.title,
      description: property.description,
      url: canonicalUrl,
      image: ogImage,
      offers: {
        '@type': 'Offer',
        price: property.price_amount,
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: property.location,
        addressLocality: 'Gurugram',
        addressRegion: 'HR',
        addressCountry: 'IN',
      },
    };

    const headTags = [
      `<title>${escapeHtml(pageTitle)}</title>`,
      `<meta name="description" content="${escapeHtml(metaDesc)}" />`,
      `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="MoneyEstate" />`,
      `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`,
      `<meta property="og:description" content="${escapeHtml(metaDesc)}" />`,
      `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
      `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`,
      `<meta name="twitter:description" content="${escapeHtml(metaDesc)}" />`,
      `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
      `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
    ].join('\n    ');

    const cleanedHtml = html
      .replace(/<title>[\s\S]*?<\/title>/i, '')
      .replace(/<meta\s+name=["']description["'][^>]*>/i, '');
    const injectedHtml = cleanedHtml.replace('</head>', `    ${headTags}\n  </head>`);

    return new Response(injectedHtml, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=60, s-maxage=300',
      },
    });
  } catch {
    return indexRes;
  }
};
