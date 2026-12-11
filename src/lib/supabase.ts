import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const rawSupabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'http://127.0.0.1:54321';
const supabaseUrl = rawSupabaseUrl
  .trim()
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'local-anon-key';

if (import.meta.env.PROD && !import.meta.env.VITE_SUPABASE_URL) {
  console.error(
    'MoneyEstate: VITE_SUPABASE_URL is not set for this deployment, so listings, leads and login cannot load. ' +
      'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your host settings and redeploy.',
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
