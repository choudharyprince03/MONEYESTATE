// =============================================================================
// MoneyEstate — Gurgaon Society Intelligence TypeScript Contracts
// =============================================================================
// Mirrors `supabase/migrations/0002_gurgaon_explorer.sql` 1:1 and provides
// typed contracts for filters, presets, URL state, compare, and cost/yield math.

export const CORRIDORS = [
  'Golf Course Road',
  'Golf Course Extension Road',
  'Dwarka Expressway',
  'Sohna Road',
  'SPR',
  'New Gurgaon',
] as const;

export type Corridor = (typeof CORRIDORS)[number];

export type PossessionStatus =
  | 'ready_to_move'
  | 'under_construction'
  | 'new_launch';

export type HreraStatus =
  | 'registered'
  | 'completed'
  | 'expired_renewed'
  | 'exempt_pre_rera'
  | 'pending';

export type OcStatus =
  | 'received'
  | 'partial'
  | 'applied'
  | 'pending'
  | 'not_applicable';

export type WaterloggingRisk = 'low' | 'moderate' | 'high';

export const BHK_OPTIONS = [2, 2.5, 3, 3.5, 4, 5] as const;
export type BhkOption = (typeof BHK_OPTIONS)[number];

export interface CommuteMins {
  cyber_city: number;
  golf_course_rd: number;
  rapid_metro: number;
  igi_airport: number;
  nh48: number;
}

/** Matches `public.society_configs` table row */
export interface SocietyConfig {
  id?: string;
  society_id: string;
  bhk: BhkOption;
  super_area_sqft: number;
  carpet_area_sqft: number;
  smallest_bedroom_sqft: number;
  smallest_bedroom_dims: string;
  buy_min_cr: number;
  buy_max_cr: number;
  price_psf_median: number;
  rent_min_k: number;
  rent_max_k: number;
  rent_yield_pct: number;
}

/** Matches `public.societies` table row (`id` is canonical URL slug) */
export interface Society {
  id: string;
  name: string;
  builder: string;
  sector: string;
  corridor: Corridor;
  lat: number;
  lng: number;
  possession_status: PossessionStatus;
  year_built: number | null;
  total_acres: number | null;
  total_units: number | null;
  hrera_id: string | null;
  hrera_status: HreraStatus;
  oc_status: OcStatus;
  waterlogging_risk: WaterloggingRisk;
  waterlogging_note: string;
  aqi_zone_note: string;
  carpet_efficiency_pct: number | null;
  maintenance_psf: number | null;
  commute_mins: CommuteMins;
  highlights: string[];
  amenities: string[];
  moneyestate_verified: boolean;
  has_active_inventory: boolean;
  active_units_count: number;
  broker_note: string;
  created_at?: string;
  updated_at?: string;
}

/** Hydrated shape via `supabase.from('societies').select('*, configs:society_configs(*)')` */
export interface SocietyWithConfigs extends Society {
  configs: SocietyConfig[];
}

/** Seed JSON file shape (`src/data/gurgaonSocieties.json`) */
export interface GurgaonSeedDataset {
  meta: {
    version: string;
    generated_at: string;
    currency: 'INR';
    notes: string;
    total_societies: number;
    active_inventory_sample_count: number;
    verified_sample_count: number;
  };
  societies: Array<
    Omit<Society, 'created_at' | 'updated_at'> & {
      configs: Array<Omit<SocietyConfig, 'id' | 'society_id'>>;
    }
  >;
}

/** Matches `public.shortlists` table row */
export interface ShortlistRecord {
  id: string;
  user_id: string;
  society_id: string;
  notes: string;
  created_at: string;
}

export type SocietyLeadIntent =
  | 'buy'
  | 'rent'
  | 'site_visit'
  | 'off_market'
  | 'price_sheet';

export type LeadIntent = SocietyLeadIntent;

export type SocietyLeadStatus =
  | 'new'
  | 'contacted'
  | 'site_visit_scheduled'
  | 'closed'
  | 'archived';

/** Payload accepted by `public.society_leads` insert-only RLS (call without `.select()`) */
export interface SocietyLeadInsert {
  society_ids: string[];
  intent: SocietyLeadIntent;
  budget_label: string;
  bhk_pref: string;
  name: string;
  phone: string;
  filter_context: Record<string, unknown>;
  source_url: string;
  honeypot?: string;
}

export interface SocietyLeadRecord extends SocietyLeadInsert {
  id: string;
  status: SocietyLeadStatus;
  notes: string;
  honeypot: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------------------------------------------------------
// Explorer Filter, Preset & URL Contract Types
// -----------------------------------------------------------------------------

export type ExplorerMode = 'buy' | 'rent';

export type PresetId =
  | 'cyber_city_20'
  | 'family_3bhk_real'
  | 'low_waterlogging'
  | 'dwarka_exp_growth'
  | 'high_rent_yield'
  | 'active_inventory';

export type SortKey =
  | 'active_first'
  | 'commute_cyber_city_asc'
  | 'smallest_bedroom_desc'
  | 'rent_yield_desc'
  | 'active_units_desc'
  | 'price_asc'
  | 'price_desc'
  | 'psf_asc';

export type WaterloggingFilter = 'any' | 'low' | 'low_moderate';

export interface PresetDefinition {
  id: PresetId;
  label: string;
  description: string;
  defaultSort: SortKey;
}

export interface ExplorerFilters {
  mode: ExplorerMode;
  preset: PresetId | null;
  query: string;
  corridors: Corridor[];
  bhk: BhkOption[];
  /** Buy mode: ₹ Cr; Rent mode: ₹ K/month */
  budgetMin: number | null;
  /** Buy mode: ₹ Cr; Rent mode: ₹ K/month */
  budgetMax: number | null;
  smallestBedroomMinSqft: number | null;
  waterlogging: WaterloggingFilter;
  possession: PossessionStatus[];
  verifiedOnly: boolean;
  activeInventoryOnly: boolean;
  sort: SortKey;
}

export interface ExplorerUrlState {
  filters: ExplorerFilters;
  shortlistIds: string[];
  compareIds: string[];
  focusId: string | null;
}

// -----------------------------------------------------------------------------
// Calculator & Bedroom Reality Verdict Types
// -----------------------------------------------------------------------------

export type StampDutyBuyerType = 'female' | 'joint' | 'male';

/** Urban Gurugram (MCG) Haryana stamp duty rates (5% female, 6% joint, 7% male) */
export const HARYANA_STAMP_DUTY_RATES: Record<StampDutyBuyerType, number> = {
  female: 0.05,
  joint: 0.06,
  male: 0.07,
};

export interface CostCalculatorInput {
  ticketPriceCr: number;
  superAreaSqft: number;
  maintenancePsf: number;
  possessionStatus: PossessionStatus;
  ocStatus: OcStatus;
  buyerType: StampDutyBuyerType;
  downPaymentPct: number;
  interestRatePct: number;
  tenureYears: number;
  monthlyRentK: number;
}

export interface CostBreakdown {
  ticketPriceInr: number;
  stampDutyPct: number;
  stampDutyInr: number;
  registrationInr: number;
  estGstPct: number;
  estGstInr: number;
  ocWarning: boolean;
  gstNote: string;
  totalAllInCostInr: number;
  loanAmountInr: number;
  monthlyEmiInr: number;
  monthlyMaintenanceInr: number;
  totalMonthlyOutflowInr: number;
  grossRentYieldPct: number;
  netRentYieldPct: number;
}

export type CostCalculatorResult = CostBreakdown;

export type BedroomVerdictTier = 'full_family' | 'standard' | 'compact';

export interface BedroomVerdict {
  tier: BedroomVerdictTier;
  label: string;
  summary: string;
}
