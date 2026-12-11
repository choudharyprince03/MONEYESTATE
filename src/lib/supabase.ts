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

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
