interface Env {
  VITE_SUPABASE_URL?: string;
  SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SUPABASE_ANON_KEY?: string;
}

interface SitemapProperty {
  slug: string;
  updated_at?: string;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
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
}): Promise<Response> => {
  const { request, env } = context;
  const origin = new URL(request.url).origin;

  const staticPaths = ['/', '/listings', '/services', '/sell', '/contact'];
  const entries: Array<{ loc: string; lastmod?: string; priority: string }> = staticPaths.map(
    (p) => ({
      loc: `${origin}${p}`,
      priority: p === '/' ? '1.0' : '0.8',
    })
  );

  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
  const supabaseKey = (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();

  if (supabaseUrl && supabaseKey) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/properties?status=eq.PUBLISHED&select=slug,updated_at&order=updated_at.desc`,
        {
          headers: buildSupabaseHeaders(supabaseKey),
        }
      );
      if (res.ok) {
        const properties = (await res.json()) as SitemapProperty[];
        for (const prop of properties) {
          if (!prop.slug) continue;
          entries.push({
            loc: `${origin}/property/${encodeURIComponent(prop.slug)}`,
            lastmod: prop.updated_at ? prop.updated_at.slice(0, 10) : undefined,
            priority: '0.9',
          });
        }
      }
    } catch {
      // Fall back to static routes if Supabase is unreachable
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>${
      entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ''
    }
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=600',
    },
  });
};
