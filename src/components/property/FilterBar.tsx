import { RotateCcw } from 'lucide-react';
import { SegmentedControl } from '../ui/SegmentedControl';
import type { PropertyFilterState, PropertySort } from '../../lib/filters';

const COMMON_GURUGRAM_SECTORS = [
  'Sector 45',
  'Sector 47',
  'Sector 73',
  'DLF Phase 2',
  'Golf Course Road',
  'Sohna Road',
];

const BUY_BUDGET_OPTIONS = [
  { label: 'Any Budget', value: '' },
  { label: 'Up to ₹1 Cr', value: '10000000' },
  { label: 'Up to ₹2.5 Cr', value: '25000000' },
  { label: 'Up to ₹5 Cr', value: '50000000' },
  { label: 'Up to ₹10 Cr', value: '100000000' },
];

const RENT_BUDGET_OPTIONS = [
  { label: 'Any Budget', value: '' },
  { label: 'Up to ₹1 Lakh/mo', value: '100000' },
  { label: 'Up to ₹2 Lakh/mo', value: '200000' },
  { label: 'Up to ₹3.5 Lakh/mo', value: '350000' },
];

const BHK_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: 'Any', value: null },
  { label: '2 BHK', value: 2 },
  { label: '3 BHK', value: 3 },
  { label: '4 BHK', value: 4 },
  { label: '5 BHK', value: 5 },
];

const TRANSACTION_OPTIONS = [
  { label: 'All', value: 'ALL' },
  { label: 'Buy', value: 'BUY' },
  { label: 'Rent', value: 'RENT' },
] as const;

export interface FilterBarProps {
  filters: PropertyFilterState;
  availableSectors: string[];
  onChange: (next: PropertyFilterState) => void;
  onReset: () => void;
}

export function FilterBar({
  filters,
  availableSectors,
  onChange,
  onReset,
}: FilterBarProps) {
  const sectorMap = new Map<string, string>();
  for (const s of [...COMMON_GURUGRAM_SECTORS, ...availableSectors]) {
    const trimmed = s.trim();
    if (trimmed && !sectorMap.has(trimmed.toLowerCase())) {
      sectorMap.set(trimmed.toLowerCase(), trimmed);
    }
  }
  const sectors = Array.from(sectorMap.values()).sort((a, b) =>
    a.localeCompare(b),
  );

  const budgetOptions =
    filters.transactionType === 'RENT'
      ? RENT_BUDGET_OPTIONS
      : BUY_BUDGET_OPTIONS;

  const hasActiveFilters =
    filters.transactionType !== 'ALL' ||
    filters.sector !== 'ALL' ||
    filters.maxBudget !== null ||
    filters.bedrooms !== null ||
    filters.sort !== 'newest';

  return (
    <section
      aria-label="Filter properties"
      className="apple-card rounded-2xl p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Transaction Type */}
        <div>
          <span className="apple-eyebrow mb-2 block text-muted">
            Looking To
          </span>
          <SegmentedControl
            options={TRANSACTION_OPTIONS}
            value={filters.transactionType}
            onChange={(transactionType) =>
              onChange({
                ...filters,
                transactionType,
                maxBudget: null,
              })
            }
            ariaLabel="Transaction type"
            rounded="full"
            className="w-full"
          />
        </div>

        {/* Sector Select */}
        <div>
          <label
            htmlFor="filter-sector"
            className="apple-eyebrow mb-2 block text-muted"
          >
            Sector / Locality
          </label>
          <select
            id="filter-sector"
            value={filters.sector}
            onChange={(e) =>
              onChange({ ...filters, sector: e.target.value || 'ALL' })
            }
            className="apple-input min-h-[48px] w-full px-3.5 text-sm font-medium text-ink"
          >
            <option value="ALL">All Gurugram Sectors</option>
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>

        {/* Max Budget */}
        <div>
          <label
            htmlFor="filter-budget"
            className="apple-eyebrow mb-2 block text-muted"
          >
            Max Budget
          </label>
          <select
            id="filter-budget"
            value={filters.maxBudget ? String(filters.maxBudget) : ''}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : null;
              onChange({ ...filters, maxBudget: val });
            }}
            className="apple-input min-h-[48px] w-full px-3.5 text-sm font-medium text-ink"
          >
            {budgetOptions.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Sort */}
        <div>
          <label
            htmlFor="filter-sort"
            className="apple-eyebrow mb-2 block text-muted"
          >
            Sort By
          </label>
          <select
            id="filter-sort"
            value={filters.sort}
            onChange={(e) =>
              onChange({ ...filters, sort: e.target.value as PropertySort })
            }
            className="apple-input min-h-[48px] w-full px-3.5 text-sm font-medium text-ink"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* BHK Pills & Reset */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="apple-eyebrow mr-1 text-muted">Bedrooms:</span>
          {BHK_OPTIONS.map((opt) => {
            const active = filters.bedrooms === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...filters, bedrooms: opt.value })}
                className={`apple-press min-h-[44px] rounded-full border px-4 text-sm font-semibold transition ${
                  active
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-surface text-ink hover:border-accent/40 hover:bg-subtle'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:border-accent/40 hover:bg-subtle"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Filters
          </button>
        )}
      </div>
    </section>
  );
}
