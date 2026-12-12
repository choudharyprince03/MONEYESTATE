import { z } from 'zod';
import type {
  Society,
  SocietyConfig,
  SocietyLeadInsert,
  SocietyLeadRecord,
  SocietyLeadStatus,
  SocietyWithConfigs,
} from '../../types/explorer';
import { notifyLead } from '../notifyLead';
import { supabase } from '../supabase';
import { normalizePhone } from '../validators';
import { loadFallbackSocieties } from './fallbackSeed';

const GUEST_SHORTLIST_KEY = 'me_shortlist_v1';

export const societyLeadSchema = z.object({
  society_ids: z.array(z.string().min(1)).max(25).default([]),
  intent: z.enum(['buy', 'rent', 'site_visit', 'off_market', 'price_sheet']),
  budget_label: z.string().trim().max(80).default(''),
  bhk_pref: z.string().trim().max(40).default(''),
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters)')
    .max(120, 'Name is too long'),
  phone: z
    .string()
    .transform((val) => normalizePhone(val))
    .refine((digits) => /^\d{10,15}$/.test(digits), {
      message: 'Enter a valid 10 to 15 digit mobile number',
    }),
  filter_context: z.record(z.unknown()).default({}),
  source_url: z.string().trim().max(2000).default(''),
  honeypot: z.literal('').default(''),
});

function sortConfigsByBhk(configs: SocietyConfig[]): SocietyConfig[] {
  return [...configs].sort((a, b) => a.bhk - b.bhk);
}

function isMissingTableOrNetworkError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('does not exist') ||
    lower.includes('42p01') ||
    lower.includes('schema cache') ||
    lower.includes('not found') ||
    lower.includes('404') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror')
  );
}

/**
 * Loads Gurgaon societies + configurations from Supabase, transparently falling
 * back to the dynamic static seed snapshot on unmigrated/local-mock environments.
 */
export async function fetchSocietiesWithConfigs(): Promise<{
  data: SocietyWithConfigs[];
  isFallback: boolean;
}> {
  try {
    const { data, error } = await supabase
      .from('societies')
      .select('*, configs:society_configs(*)')
      .order('has_active_inventory', { ascending: false })
      .order('active_units_count', { ascending: false })
      .order('name', { ascending: true });

    if (error || !data || data.length === 0) {
      const fallback = await loadFallbackSocieties();
      return {
        data: fallback.map((s) => ({ ...s, configs: sortConfigsByBhk(s.configs) })),
        isFallback: true,
      };
    }

    const hydrated = (data as unknown as SocietyWithConfigs[]).map((soc) => ({
      ...soc,
      configs: sortConfigsByBhk(soc.configs ?? []),
    }));

    return { data: hydrated, isFallback: false };
  } catch {
    const fallback = await loadFallbackSocieties();
    return {
      data: fallback.map((s) => ({ ...s, configs: sortConfigsByBhk(s.configs) })),
      isFallback: true,
    };
  }
}

// -----------------------------------------------------------------------------
// Guest & Authenticated Shortlist Persistence
// -----------------------------------------------------------------------------

export function getGuestShortlist(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_SHORTLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((item): item is string => typeof item === 'string')),
    );
  } catch {
    return [];
  }
}

export function setGuestShortlist(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(ids.filter(Boolean)));
    window.localStorage.setItem(GUEST_SHORTLIST_KEY, JSON.stringify(unique));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export async function fetchUserShortlist(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('shortlists')
    .select('society_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableOrNetworkError(error.message)) {
      return getGuestShortlist();
    }
    throw new Error(error.message);
  }

  return ((data ?? []) as Array<{ society_id: string }>).map(
    (row) => row.society_id,
  );
}

export async function toggleUserShortlist(
  userId: string,
  societyId: string,
  currentlySaved: boolean,
): Promise<void> {
  if (currentlySaved) {
    const { error } = await supabase
      .from('shortlists')
      .delete()
      .eq('user_id', userId)
      .eq('society_id', societyId);

    if (error && !isMissingTableOrNetworkError(error.message)) {
      throw new Error(error.message);
    }
    return;
  }

  const { error } = await supabase.from('shortlists').upsert(
    {
      user_id: userId,
      society_id: societyId,
    } as never,
    { onConflict: 'user_id,society_id' },
  );

  if (error && !isMissingTableOrNetworkError(error.message)) {
    throw new Error(error.message);
  }
}

export async function mergeGuestShortlistToUser(
  userId: string,
  guestIds: string[],
): Promise<string[]> {
  const uniqueGuestIds = Array.from(new Set(guestIds.filter(Boolean)));
  if (uniqueGuestIds.length > 0) {
    const rows = uniqueGuestIds.map((societyId) => ({
      user_id: userId,
      society_id: societyId,
    }));
    const { error } = await supabase
      .from('shortlists')
      .upsert(rows as never, { onConflict: 'user_id,society_id' });

    if (error && isMissingTableOrNetworkError(error.message)) {
      return Array.from(new Set([...getGuestShortlist(), ...uniqueGuestIds]));
    }
  }

  return fetchUserShortlist(userId);
}

// -----------------------------------------------------------------------------
// Public Lead Submission (Anon INSERT-Only, No .select())
// -----------------------------------------------------------------------------

export async function submitSocietyLead(
  payload: SocietyLeadInsert,
): Promise<{ savedToDb: boolean }> {
  const parsed = societyLeadSchema.parse({
    ...payload,
    honeypot: payload.honeypot ?? '',
  });

  const insertBody = {
    society_ids: parsed.society_ids,
    intent: parsed.intent,
    budget_label: parsed.budget_label,
    bhk_pref: parsed.bhk_pref,
    name: parsed.name,
    phone: parsed.phone,
    filter_context: parsed.filter_context,
    source_url: parsed.source_url,
    honeypot: parsed.honeypot,
  };

  let savedToDb = false;

  // CRITICAL: Never chain .select() — anon has INSERT-only access on society_leads.
  const { error } = await supabase
    .from('society_leads')
    .insert(insertBody as never);

  if (error) {
    if (error.message.toLowerCase().includes('rate limit')) {
      throw new Error(
        'Too many requests from this number recently. Please chat on WhatsApp or try again shortly.',
      );
    }
    if (!isMissingTableOrNetworkError(error.message)) {
      throw new Error(error.message);
    }
  } else {
    savedToDb = true;
  }

  const societySummary =
    parsed.society_ids.length > 0
      ? parsed.society_ids.join(', ')
      : 'General Gurgaon Finder';

  void notifyLead({
    name: parsed.name,
    phone: parsed.phone,
    source: parsed.intent === 'site_visit' ? 'VISIT_REQUEST' : 'PROPERTY_PAGE',
    property_title: societySummary,
    message: [
      `Explorer Intent: ${parsed.intent}`,
      parsed.bhk_pref ? `BHK: ${parsed.bhk_pref}` : '',
      parsed.budget_label ? `Budget: ${parsed.budget_label}` : '',
      parsed.source_url ? `Board: ${parsed.source_url}` : '',
    ]
      .filter(Boolean)
      .join(' | '),
  });

  return { savedToDb };
}

// -----------------------------------------------------------------------------
// Admin Desk Helpers (Protected by RLS public.is_admin())
// -----------------------------------------------------------------------------

export type AdminSocietyPatch = Partial<
  Pick<
    Society,
    | 'has_active_inventory'
    | 'active_units_count'
    | 'moneyestate_verified'
    | 'broker_note'
    | 'hrera_id'
    | 'hrera_status'
    | 'oc_status'
    | 'waterlogging_risk'
    | 'waterlogging_note'
  >
>;

export type NewSocietyInput = Omit<Society, 'created_at' | 'updated_at'>;
export type NewSocietyConfigInput = Omit<SocietyConfig, 'id' | 'society_id'>;

export async function createSocietyAdmin(
  society: NewSocietyInput,
  configs: NewSocietyConfigInput[],
): Promise<SocietyWithConfigs> {
  const { data: createdSociety, error: socErr } = await supabase
    .from('societies')
    .insert(society as never)
    .select('*')
    .single();

  if (socErr) {
    if (socErr.code === '23505' || socErr.message.toLowerCase().includes('duplicate')) {
      throw new Error(`A society with slug "${society.id}" already exists.`);
    }
    throw new Error(socErr.message);
  }

  let createdConfigs: SocietyConfig[] = [];
  if (configs.length > 0) {
    const configRows = configs.map((c) => ({
      ...c,
      society_id: society.id,
    }));

    const { data: cfgData, error: cfgErr } = await supabase
      .from('society_configs')
      .insert(configRows as never)
      .select('*');

    if (cfgErr) {
      // Roll back the society row so we don't leave a society with missing configs
      await supabase.from('societies').delete().eq('id', society.id);
      throw new Error(`Failed to save BHK configs: ${cfgErr.message}`);
    }

    createdConfigs = sortConfigsByBhk((cfgData ?? []) as unknown as SocietyConfig[]);
  }

  return {
    ...(createdSociety as unknown as Society),
    configs: createdConfigs,
  };
}

export async function updateSocietyAdmin(
  id: string,
  patch: AdminSocietyPatch,
): Promise<Society> {
  const { data, error } = await supabase
    .from('societies')
    .update(patch as never)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as unknown as Society;
}

export async function deleteSocietyAdmin(id: string): Promise<void> {
  const { error } = await supabase
    .from('societies')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function upsertSocietyConfigAdmin(
  config: SocietyConfig,
): Promise<SocietyConfig> {
  const { data, error } = await supabase
    .from('society_configs')
    .upsert(config as never, { onConflict: 'society_id,bhk' })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as unknown as SocietyConfig;
}

export async function listSocietyLeads(): Promise<SocietyLeadRecord[]> {
  const { data, error } = await supabase
    .from('society_leads')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableOrNetworkError(error.message)) {
      return [];
    }
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as SocietyLeadRecord[];
}

export async function updateSocietyLeadStatus(
  id: string,
  status: SocietyLeadStatus,
  notes?: string,
): Promise<void> {
  const patch: { status: SocietyLeadStatus; notes?: string } = { status };
  if (notes !== undefined) {
    patch.notes = notes;
  }

  const { error } = await supabase
    .from('society_leads')
    .update(patch as never)
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
