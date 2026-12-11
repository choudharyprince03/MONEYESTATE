import { compressPropertyPhoto } from './imageCompression';
import { notifyLead } from './notifyLead';
import { supabase } from './supabase';
import type {
  Database,
  Lead,
  LeadSource,
  LeadStatus,
  Property,
  SiteSettings,
  Testimonial,
} from '../types/database';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PropertyInsert = Database['public']['Tables']['properties']['Insert'];
export type PropertyUpdate = Database['public']['Tables']['properties']['Update'];
export type SiteSettingsUpdate =
  Database['public']['Tables']['site_settings']['Update'];

export interface CreateLeadInput {
  name: string;
  phone: string;
  message?: string;
  source: LeadSource;
  property_id?: string | null;
  property_title?: string | null;
  honeypot: string;
}

// --- Public API ---

export async function listPublishedProperties(): Promise<Property[]> {
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .eq('status', 'PUBLISHED')
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as Property[];
}

export async function getPropertyBySlugOrId(
  slugOrId: string,
): Promise<Property | null> {
  const column = UUID_REGEX.test(slugOrId) ? 'id' : 'slug';
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .eq(column, slugOrId)
    .eq('status', 'PUBLISHED')
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  return (data as Property | null) ?? null;
}

export async function listTestimonials(): Promise<Testimonial[]> {
  const { data, error } = await supabase
    .from('testimonials')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as Testimonial[];
}

export async function getSiteSettings(): Promise<SiteSettings | null> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  return (data as SiteSettings | null) ?? null;
}

export async function createLead(input: CreateLeadInput): Promise<void> {
  const payload = {
    name: input.name.trim(),
    phone: input.phone.trim(),
    message: (input.message ?? '').trim(),
    source: input.source,
    property_id: input.property_id ?? null,
    property_title: input.property_title ?? null,
    honeypot: input.honeypot,
  };

  // CRITICAL: Never chain .select() here — anon has INSERT-only access on leads.
  const { error } = await supabase.from('leads').insert(payload as never);

  if (error) {
    throw new Error(error.message);
  }

  void notifyLead({
    name: payload.name,
    phone: payload.phone,
    message: payload.message,
    source: payload.source,
    property_title: payload.property_title,
  });
}

// --- Admin API ---

export async function adminListProperties(): Promise<Property[]> {
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as Property[];
}

export async function adminCreateProperty(
  payload: PropertyInsert,
): Promise<Property> {
  const { data, error } = await supabase
    .from('properties')
    .insert(payload as never)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as Property;
}

export async function adminUpdateProperty(
  id: string,
  patch: PropertyUpdate,
): Promise<Property> {
  const { data, error } = await supabase
    .from('properties')
    .update(patch as never)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as Property;
}

export async function adminDeleteProperty(id: string): Promise<void> {
  const { error } = await supabase.from('properties').delete().eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function adminDeleteSampleProperties(): Promise<void> {
  const { error } = await supabase
    .from('properties')
    .delete()
    .eq('is_sample', true);

  if (error) {
    throw new Error(error.message);
  }
}

export async function adminUploadPropertyPhoto(file: File): Promise<string> {
  const compressed = await compressPropertyPhoto(file);
  const ext = compressed.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `listings/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from('property-photos')
    .upload(filePath, compressed, {
      contentType: compressed.type,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage
    .from('property-photos')
    .getPublicUrl(filePath);

  return data.publicUrl;
}

export async function adminListLeads(): Promise<Lead[]> {
  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as Lead[];
}

export async function adminUpdateLead(
  id: string,
  patch: { status?: LeadStatus; notes?: string },
): Promise<Lead> {
  const { data, error } = await supabase
    .from('leads')
    .update(patch as never)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as Lead;
}

export async function adminUpdateSettings(
  patch: SiteSettingsUpdate,
): Promise<SiteSettings> {
  const { data, error } = await supabase
    .from('site_settings')
    .update(patch as never)
    .eq('id', 1)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as SiteSettings;
}
