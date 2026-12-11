import type { Property, TransactionType } from '../types/database';

export type PropertySort = 'newest' | 'price_asc' | 'price_desc';

export interface PropertyFilterState {
  transactionType: 'ALL' | TransactionType;
  sector: 'ALL' | string;
  maxBudget: number | null;
  bedrooms: number | null;
  sort: PropertySort;
}

export const DEFAULT_FILTERS: PropertyFilterState = {
  transactionType: 'ALL',
  sector: 'ALL',
  maxBudget: null,
  bedrooms: null,
  sort: 'newest',
};

/**
 * Filters and sorts properties without mutating the source array.
 */
export function filterAndSortProperties(
  items: readonly Property[],
  filters: PropertyFilterState,
): Property[] {
  const filtered = items.filter((item) => {
    if (
      filters.transactionType !== 'ALL' &&
      item.transaction_type !== filters.transactionType
    ) {
      return false;
    }

    if (
      filters.sector !== 'ALL' &&
      item.sector.toLowerCase() !== filters.sector.toLowerCase()
    ) {
      return false;
    }

    if (filters.maxBudget !== null && item.price_amount > filters.maxBudget) {
      return false;
    }

    if (filters.bedrooms !== null && item.bedrooms !== filters.bedrooms) {
      return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    if (filters.sort === 'price_asc') {
      return a.price_amount - b.price_amount;
    }
    if (filters.sort === 'price_desc') {
      return b.price_amount - a.price_amount;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

/**
 * Parses URLSearchParams into a validated PropertyFilterState.
 */
export function parseFiltersFromSearchParams(
  params: URLSearchParams,
): PropertyFilterState {
  const tx = params.get('type');
  const transactionType: PropertyFilterState['transactionType'] =
    tx === 'BUY' || tx === 'RENT' ? tx : 'ALL';

  const rawSector = params.get('sector')?.trim();
  const sector = rawSector && rawSector.length > 0 ? rawSector : 'ALL';

  const rawBudget = params.get('maxBudget');
  const parsedBudget = rawBudget ? Number(rawBudget) : NaN;
  const maxBudget =
    Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : null;

  const rawBeds = params.get('bedrooms');
  const parsedBeds = rawBeds ? Number(rawBeds) : NaN;
  const bedrooms =
    Number.isInteger(parsedBeds) && parsedBeds > 0 ? parsedBeds : null;

  const rawSort = params.get('sort');
  const sort: PropertySort =
    rawSort === 'price_asc' || rawSort === 'price_desc' || rawSort === 'newest'
      ? rawSort
      : 'newest';

  return {
    transactionType,
    sector,
    maxBudget,
    bedrooms,
    sort,
  };
}

/**
 * Serializes active filters to URLSearchParams, omitting default values.
 */
export function serializeFiltersToSearchParams(
  filters: PropertyFilterState,
): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.transactionType !== 'ALL') {
    params.set('type', filters.transactionType);
  }
  if (filters.sector !== 'ALL') {
    params.set('sector', filters.sector);
  }
  if (filters.maxBudget !== null && filters.maxBudget > 0) {
    params.set('maxBudget', String(filters.maxBudget));
  }
  if (filters.bedrooms !== null && filters.bedrooms > 0) {
    params.set('bedrooms', String(filters.bedrooms));
  }
  if (filters.sort !== 'newest') {
    params.set('sort', filters.sort);
  }

  return params;
}
