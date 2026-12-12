import type {
  ShortlistRecord,
  Society,
  SocietyConfig,
  SocietyLeadInsert,
  SocietyLeadRecord,
} from './explorer';

export type PropertyStatus = 'DRAFT' | 'PUBLISHED' | 'SOLD';
export type TransactionType = 'BUY' | 'RENT';
export type PropertyType = 'RESIDENTIAL' | 'COMMERCIAL' | 'PLOT' | 'BUILDER_FLOOR';
export type AreaUnit = 'sq.yd' | 'sq.ft';

export type LeadSource =
  | 'HOME_PAGE'
  | 'PROPERTY_PAGE'
  | 'VISIT_REQUEST'
  | 'CONTACT_PAGE'
  | 'SELL_PAGE'
  | 'SERVICES_PAGE';

export type LeadStatus = 'NEW' | 'CONTACTED' | 'VISIT' | 'CLOSED' | 'LOST';

export interface Property {
  id: string;
  slug: string;
  title: string;
  status: PropertyStatus;
  transaction_type: TransactionType;
  property_type: PropertyType;
  price_amount: number;
  sector: string;
  location: string;
  bedrooms: number;
  bathrooms: number;
  area_size: number;
  area_unit: AreaUnit;
  possession_status: string;
  rera_id: string | null;
  description: string;
  amenities: string[];
  images: string[];
  video_url: string | null;
  featured: boolean;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  message: string;
  source: LeadSource;
  property_id: string | null;
  property_title: string | null;
  status: LeadStatus;
  notes: string;
  honeypot: string;
  created_at: string;
  updated_at: string;
}

export interface Testimonial {
  id: string;
  client_name: string;
  client_location: string;
  review: string;
  rating: number;
  is_published: boolean;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  business_name: string | null;
  director_name: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  office_address: string | null;
  business_hours: string | null;
  rera_note: string | null;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      properties: {
        Row: Property;
        Insert: Omit<Property, 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Property, 'id' | 'created_at'>>;
      };
      leads: {
        Row: Lead;
        Insert: Omit<Lead, 'id' | 'created_at' | 'updated_at' | 'status' | 'notes'> & {
          id?: string;
          status?: LeadStatus;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Lead, 'id' | 'created_at'>>;
      };
      testimonials: {
        Row: Testimonial;
        Insert: Omit<Testimonial, 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<Testimonial, 'id' | 'created_at'>>;
      };
      site_settings: {
        Row: SiteSettings;
        Insert: Omit<SiteSettings, 'updated_at'> & {
          updated_at?: string;
        };
        Update: Partial<Omit<SiteSettings, 'id'>>;
      };
      societies: {
        Row: Society & { created_at: string; updated_at: string };
        Insert: Omit<Society, 'created_at' | 'updated_at'> & {
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Society, 'id' | 'created_at'>>;
      };
      society_configs: {
        Row: Required<SocietyConfig>;
        Insert: Omit<SocietyConfig, 'id'> & { id?: string };
        Update: Partial<Omit<SocietyConfig, 'id'>>;
      };
      shortlists: {
        Row: ShortlistRecord;
        Insert: Omit<ShortlistRecord, 'id' | 'user_id' | 'notes' | 'created_at'> & {
          id?: string;
          user_id?: string;
          notes?: string;
          created_at?: string;
        };
        Update: Partial<Omit<ShortlistRecord, 'id' | 'user_id' | 'created_at'>>;
      };
      society_leads: {
        Row: SocietyLeadRecord;
        Insert: SocietyLeadInsert & {
          id?: string;
          status?: SocietyLeadRecord['status'];
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<SocietyLeadRecord, 'id' | 'created_at'>>;
      };
    };
  };
}
