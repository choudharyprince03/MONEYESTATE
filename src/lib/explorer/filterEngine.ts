import type { Property } from '../../types/database';
import {
  BHK_OPTIONS,
  CORRIDORS,
  type BhkOption,
  type Corridor,
  type ExplorerFilters,
  type ExplorerMode,
  type ExplorerUrlState,
  type PossessionStatus,
  type PresetDefinition,
  type PresetId,
  type Society,
  type SocietyConfig,
  type SocietyWithConfigs,
  type SortKey,
  type WaterloggingFilter,
} from '../../types/explorer';

export const BUY_BUDGET_MIN_CR = 0.8;
export const BUY_BUDGET_MAX_CR = 15;
export const RENT_BUDGET_MIN_K = 25;
export const RENT_BUDGET_MAX_K = 250;

export const EXPLORER_PRESETS: PresetDefinition[] = [
  {
    id: 'cyber_city_20',
    label: 'Cyber City 20m',
    description: 'Within 20 mins drive of Cyber City',
    defaultSort: 'commute_cyber_city_asc',
  },
  {
    id: 'family_3bhk_real',
    label: 'Family 3BHK — Real Rooms',
    description: '3 / 3.5 BHK with smallest bedroom ≥ 120 sq ft',
    defaultSort: 'smallest_bedroom_desc',
  },
  {
    id: 'low_waterlogging',
    label: 'Low Waterlogging Risk',
    description: 'Elevated drainage & low monsoon risk',
    defaultSort: 'active_first',
  },
  {
    id: 'dwarka_exp_growth',
    label: 'Dwarka Exp Growth',
    description: 'Dwarka Expressway corridor societies',
    defaultSort: 'active_first',
  },
  {
    id: 'high_rent_yield',
    label: 'High Rent Yield',
    description: 'Gross rental yield ≥ 3.6% p.a.',
    defaultSort: 'rent_yield_desc',
  },
  {
    id: 'active_inventory',
    label: 'Active MoneyEstate Units',
    description: 'Societies with live units via MoneyEstate Desk',
    defaultSort: 'active_units_desc',
  },
];

export const DEFAULT_FILTERS: ExplorerFilters = {
  mode: 'buy',
  preset: null,
  query: '',
  corridors: [],
  bhk: [],
  budgetMin: null,
  budgetMax: null,
  smallestBedroomMinSqft: null,
  waterlogging: 'any',
  possession: [],
  verifiedOnly: false,
  activeInventoryOnly: false,
  sort: 'active_first',
};

const VALID_CORRIDORS = new Set<string>(CORRIDORS);
const VALID_BHK = new Set<number>(BHK_OPTIONS);
const VALID_POSSESSION = new Set<PossessionStatus>([
  'ready_to_move',
  'under_construction',
  'new_launch',
]);
const VALID_PRESETS = new Set<PresetId>(EXPLORER_PRESETS.map((p) => p.id));
const VALID_SORTS = new Set<SortKey>([
  'active_first',
  'commute_cyber_city_asc',
  'smallest_bedroom_desc',
  'rent_yield_desc',
  'active_units_desc',
  'price_asc',
  'price_desc',
  'psf_asc',
]);

/**
 * Returns configurations of a society that satisfy all config-level constraints
 * on the SAME configuration row (preventing cross-row false positives).
 */
export function getMatchingConfigs(
  society: SocietyWithConfigs,
  filters: ExplorerFilters,
): SocietyConfig[] {
  return society.configs.filter((cfg) => {
    if (filters.bhk.length > 0 && !filters.bhk.includes(cfg.bhk)) {
      return false;
    }

    if (
      filters.smallestBedroomMinSqft !== null &&
      cfg.smallest_bedroom_sqft < filters.smallestBedroomMinSqft
    ) {
      return false;
    }

    if (filters.mode === 'buy') {
      if (filters.budgetMin !== null && cfg.buy_max_cr < filters.budgetMin) {
        return false;
      }
      if (filters.budgetMax !== null && cfg.buy_min_cr > filters.budgetMax) {
        return false;
      }
    } else {
      if (filters.budgetMin !== null && cfg.rent_max_k < filters.budgetMin) {
        return false;
      }
      if (filters.budgetMax !== null && cfg.rent_min_k > filters.budgetMax) {
        return false;
      }
    }

    if (filters.preset === 'family_3bhk_real') {
      if ((cfg.bhk !== 3 && cfg.bhk !== 3.5) || cfg.smallest_bedroom_sqft < 120) {
        return false;
      }
    }

    if (filters.preset === 'high_rent_yield' && cfg.rent_yield_pct < 3.6) {
      return false;
    }

    return true;
  });
}

function hasActiveConfigConstraint(filters: ExplorerFilters): boolean {
  return (
    filters.bhk.length > 0 ||
    filters.budgetMin !== null ||
    filters.budgetMax !== null ||
    filters.smallestBedroomMinSqft !== null ||
    filters.preset === 'family_3bhk_real' ||
    filters.preset === 'high_rent_yield'
  );
}

function getRepresentativeMinPrice(
  society: SocietyWithConfigs,
  filters: ExplorerFilters,
): number {
  const pool = getMatchingConfigs(society, filters);
  const configs = pool.length > 0 ? pool : society.configs;
  if (configs.length === 0) {
    return Number.POSITIVE_INFINITY;
  }
  return filters.mode === 'buy'
    ? Math.min(...configs.map((c) => c.buy_min_cr))
    : Math.min(...configs.map((c) => c.rent_min_k));
}

function getRepresentativeMaxPrice(
  society: SocietyWithConfigs,
  filters: ExplorerFilters,
): number {
  const pool = getMatchingConfigs(society, filters);
  const configs = pool.length > 0 ? pool : society.configs;
  if (configs.length === 0) {
    return Number.NEGATIVE_INFINITY;
  }
  return filters.mode === 'buy'
    ? Math.max(...configs.map((c) => c.buy_max_cr))
    : Math.max(...configs.map((c) => c.rent_max_k));
}

function getRepresentativeMinPsf(
  society: SocietyWithConfigs,
  filters: ExplorerFilters,
): number {
  const pool = getMatchingConfigs(society, filters);
  const configs = pool.length > 0 ? pool : society.configs;
  if (configs.length === 0) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.min(...configs.map((c) => c.price_psf_median));
}

function getRepresentativeMaxBedroom(
  society: SocietyWithConfigs,
  filters: ExplorerFilters,
): number {
  const pool = getMatchingConfigs(society, filters);
  const configs = pool.length > 0 ? pool : society.configs;
  if (configs.length === 0) {
    return 0;
  }
  return Math.max(...configs.map((c) => c.smallest_bedroom_sqft));
}

function getRepresentativeMaxYield(
  society: SocietyWithConfigs,
  filters: ExplorerFilters,
): number {
  const pool = getMatchingConfigs(society, filters);
  const configs = pool.length > 0 ? pool : society.configs;
  if (configs.length === 0) {
    return 0;
  }
  return Math.max(...configs.map((c) => c.rent_yield_pct));
}

/**
 * Filters and sorts Gurgaon societies using exact schema fields, same-row
 * configuration predicates, and single-active preset logic.
 */
export function filterAndSortSocieties(
  societies: SocietyWithConfigs[],
  filters: ExplorerFilters,
): SocietyWithConfigs[] {
  const query = filters.query.trim().toLowerCase();
  const requireConfigMatch = hasActiveConfigConstraint(filters);

  const filtered = societies.filter((society) => {
    if (query) {
      const haystack = [
        society.name,
        society.sector,
        society.builder,
        society.corridor,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    if (
      filters.corridors.length > 0 &&
      !filters.corridors.includes(society.corridor)
    ) {
      return false;
    }

    if (filters.waterlogging === 'low' && society.waterlogging_risk !== 'low') {
      return false;
    }
    if (
      filters.waterlogging === 'low_moderate' &&
      society.waterlogging_risk === 'high'
    ) {
      return false;
    }

    if (
      filters.possession.length > 0 &&
      !filters.possession.includes(society.possession_status)
    ) {
      return false;
    }

    if (filters.verifiedOnly && !society.moneyestate_verified) {
      return false;
    }

    if (
      filters.activeInventoryOnly &&
      !(society.has_active_inventory && society.active_units_count > 0)
    ) {
      return false;
    }

    if (filters.preset === 'cyber_city_20' && society.commute_mins.cyber_city > 20) {
      return false;
    }
    if (filters.preset === 'low_waterlogging' && society.waterlogging_risk !== 'low') {
      return false;
    }
    if (
      filters.preset === 'dwarka_exp_growth' &&
      society.corridor !== 'Dwarka Expressway'
    ) {
      return false;
    }
    if (
      filters.preset === 'active_inventory' &&
      !(society.has_active_inventory && society.active_units_count > 0)
    ) {
      return false;
    }

    if (requireConfigMatch && getMatchingConfigs(society, filters).length === 0) {
      return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'commute_cyber_city_asc':
        return a.commute_mins.cyber_city - b.commute_mins.cyber_city ||
          a.name.localeCompare(b.name);
      case 'smallest_bedroom_desc':
        return (
          getRepresentativeMaxBedroom(b, filters) -
            getRepresentativeMaxBedroom(a, filters) ||
          a.name.localeCompare(b.name)
        );
      case 'rent_yield_desc':
        return (
          getRepresentativeMaxYield(b, filters) -
            getRepresentativeMaxYield(a, filters) ||
          a.name.localeCompare(b.name)
        );
      case 'active_units_desc':
        return (
          b.active_units_count - a.active_units_count ||
          Number(b.moneyestate_verified) - Number(a.moneyestate_verified) ||
          a.name.localeCompare(b.name)
        );
      case 'price_asc':
        return (
          getRepresentativeMinPrice(a, filters) -
            getRepresentativeMinPrice(b, filters) ||
          a.name.localeCompare(b.name)
        );
      case 'price_desc':
        return (
          getRepresentativeMaxPrice(b, filters) -
            getRepresentativeMaxPrice(a, filters) ||
          a.name.localeCompare(b.name)
        );
      case 'psf_asc':
        return (
          getRepresentativeMinPsf(a, filters) -
            getRepresentativeMinPsf(b, filters) ||
          a.name.localeCompare(b.name)
        );
      case 'active_first':
      default: {
        const activeDiff =
          Number(b.has_active_inventory && b.active_units_count > 0) -
          Number(a.has_active_inventory && a.active_units_count > 0);
        if (activeDiff !== 0) return activeDiff;
        const countDiff = b.active_units_count - a.active_units_count;
        if (countDiff !== 0) return countDiff;
        const verifiedDiff =
          Number(b.moneyestate_verified) - Number(a.moneyestate_verified);
        if (verifiedDiff !== 0) return verifiedDiff;
        return a.name.localeCompare(b.name);
      }
    }
  });
}

function parseCsvList(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseFiniteNumber(raw: string | null): number | null {
  if (!raw) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

/**
 * Hydrates explorer filters, shortlist, compare IDs, and focused society ID
 * from URL query parameters (`/explore?...`).
 */
export function parseExplorerUrl(searchParams: URLSearchParams): ExplorerUrlState {
  const modeParam = searchParams.get('mode');
  const mode: ExplorerMode = modeParam === 'rent' ? 'rent' : 'buy';

  const presetParam = searchParams.get('preset');
  const preset: PresetId | null =
    presetParam && VALID_PRESETS.has(presetParam as PresetId)
      ? (presetParam as PresetId)
      : null;

  const corridors = parseCsvList(searchParams.get('corridors')).filter(
    (c): c is Corridor => VALID_CORRIDORS.has(c),
  );

  const bhk = parseCsvList(searchParams.get('bhk'))
    .map(Number)
    .filter((n): n is BhkOption => VALID_BHK.has(n));

  const wlParam = searchParams.get('wl');
  const waterlogging: WaterloggingFilter =
    wlParam === 'low' ? 'low' : wlParam === 'mod' ? 'low_moderate' : 'any';

  const possession = parseCsvList(searchParams.get('poss')).filter(
    (p): p is PossessionStatus => VALID_POSSESSION.has(p as PossessionStatus),
  );

  const sortParam = searchParams.get('sort');
  const sort: SortKey =
    sortParam && VALID_SORTS.has(sortParam as SortKey)
      ? (sortParam as SortKey)
      : 'active_first';

  const shortlistIds = Array.from(new Set(parseCsvList(searchParams.get('sl'))));
  const compareIds = Array.from(
    new Set(parseCsvList(searchParams.get('cmp'))),
  ).slice(0, 3);
  const focusRaw = searchParams.get('focus')?.trim() || null;

  return {
    filters: {
      mode,
      preset,
      query: searchParams.get('q') ?? '',
      corridors,
      bhk,
      budgetMin: parseFiniteNumber(searchParams.get('bmin')),
      budgetMax: parseFiniteNumber(searchParams.get('bmax')),
      smallestBedroomMinSqft: parseFiniteNumber(searchParams.get('sbed')),
      waterlogging,
      possession,
      verifiedOnly: searchParams.get('ver') === '1',
      activeInventoryOnly: searchParams.get('inv') === '1',
      sort,
    },
    shortlistIds,
    compareIds,
    focusId: focusRaw,
  };
}

/**
 * Serializes explorer filters and Family Board state into clean query params,
 * omitting default values to keep shared WhatsApp URLs short.
 */
export function serializeExplorerUrl(
  filters: ExplorerFilters,
  shortlistIds: string[],
  compareIds: string[],
  focusId: string | null,
): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.mode !== 'buy') params.set('mode', filters.mode);
  if (filters.preset) params.set('preset', filters.preset);
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.corridors.length > 0) {
    params.set('corridors', filters.corridors.join(','));
  }
  if (filters.bhk.length > 0) {
    params.set('bhk', filters.bhk.join(','));
  }
  if (filters.budgetMin !== null) params.set('bmin', String(filters.budgetMin));
  if (filters.budgetMax !== null) params.set('bmax', String(filters.budgetMax));
  if (filters.smallestBedroomMinSqft !== null) {
    params.set('sbed', String(filters.smallestBedroomMinSqft));
  }
  if (filters.waterlogging === 'low') params.set('wl', 'low');
  if (filters.waterlogging === 'low_moderate') params.set('wl', 'mod');
  if (filters.possession.length > 0) {
    params.set('poss', filters.possession.join(','));
  }
  if (filters.verifiedOnly) params.set('ver', '1');
  if (filters.activeInventoryOnly) params.set('inv', '1');
  if (filters.sort !== 'active_first') params.set('sort', filters.sort);

  const uniqueShortlist = Array.from(new Set(shortlistIds)).filter(Boolean);
  if (uniqueShortlist.length > 0) {
    params.set('sl', uniqueShortlist.join(','));
  }

  const uniqueCompare = Array.from(new Set(compareIds))
    .filter(Boolean)
    .slice(0, 3);
  if (uniqueCompare.length > 0) {
    params.set('cmp', uniqueCompare.join(','));
  }

  if (focusId) {
    params.set('focus', focusId);
  }

  return params;
}

function normalizeSectorToken(sector: string): string {
  return sector.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Cross-links live published MoneyEstate listings (`public.properties`) that
 * belong to the same Gurgaon sector or reference the society name.
 */
export function matchLiveProperties(
  society: Pick<Society, 'name' | 'sector'>,
  properties: Property[],
): Property[] {
  const targetSector = normalizeSectorToken(society.sector);
  const societyNameLower = society.name.toLowerCase();
  const shortTokens = societyNameLower
    .replace(/\b(dlf|the|sector|awho|group)\b/g, '')
    .trim();

  return properties.filter((prop) => {
    if (prop.status !== 'PUBLISHED') return false;

    const propSector = normalizeSectorToken(prop.sector);
    if (propSector && targetSector && propSector === targetSector) {
      return true;
    }

    const propText = `${prop.title} ${prop.location}`.toLowerCase();
    if (propText.includes(societyNameLower)) {
      return true;
    }
    if (shortTokens.length >= 6 && propText.includes(shortTokens)) {
      return true;
    }

    return false;
  });
}
