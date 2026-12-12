import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BHK_OPTIONS,
  CORRIDORS,
  type BhkOption,
  type Corridor,
  type ExplorerFilters,
  type ExplorerMode,
  type PossessionStatus,
  type PresetDefinition,
  type PresetId,
  type SortKey,
  type WaterloggingFilter,
} from '../../types/explorer';
import { SegmentedControl } from '../ui/SegmentedControl';

export interface FilterBarProps {
  filters: ExplorerFilters;
  presets: ReadonlyArray<PresetDefinition>;
  hasActiveFilters: boolean;
  copiedShareLink: boolean;
  onUpdateFilters: (patch: Partial<ExplorerFilters>) => void;
  onSelectPreset: (presetId: PresetId) => void;
  onResetFilters: () => void;
  onCopyShareLink: () => void;
}

type ActivePopover = 'budget' | 'bhk' | 'corridor' | 'more' | null;

const MODE_OPTIONS: ReadonlyArray<{ value: ExplorerMode; label: string }> = [
  { value: 'buy', label: 'Buy' },
  { value: 'rent', label: 'Rent' },
];

const SORT_LABELS: ReadonlyArray<{ value: SortKey; label: string }> = [
  { value: 'active_first', label: 'Desk Priority' },
  { value: 'commute_cyber_city_asc', label: 'Cyber City Commute' },
  { value: 'smallest_bedroom_desc', label: 'Largest Min Room' },
  { value: 'rent_yield_desc', label: 'Highest Rent Yield' },
  { value: 'active_units_desc', label: 'Most Active Units' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'psf_asc', label: 'Lowest ₹/sq ft' },
];

const BUY_BUDGET_CHIPS = [
  { label: 'Under ₹2 Cr', min: null, max: 2 },
  { label: '₹2 – 4 Cr', min: 2, max: 4 },
  { label: '₹4 – 7 Cr', min: 4, max: 7 },
  { label: '₹7+ Cr', min: 7, max: null },
] as const;

const RENT_BUDGET_CHIPS = [
  { label: 'Under ₹50K', min: null, max: 50 },
  { label: '₹50K – 1L', min: 50, max: 100 },
  { label: '₹1L – 1.75L', min: 100, max: 175 },
  { label: '₹1.75L+', min: 175, max: null },
] as const;

const POSSESSION_OPTIONS: ReadonlyArray<{ value: PossessionStatus; label: string }> = [
  { value: 'ready_to_move', label: 'Ready to Move' },
  { value: 'under_construction', label: 'Under Construction' },
  { value: 'new_launch', label: 'New Launch' },
];

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((x) => x !== item)
    : [...list, item];
}

export function FilterBar({
  filters,
  presets,
  hasActiveFilters,
  copiedShareLink,
  onUpdateFilters,
  onSelectPreset,
  onResetFilters,
  onCopyShareLink,
}: FilterBarProps) {
  const [openPopover, setOpenPopover] = useState<ActivePopover>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openPopover) return;
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [openPopover]);

  const budgetChips =
    filters.mode === 'rent' ? RENT_BUDGET_CHIPS : BUY_BUDGET_CHIPS;

  const budgetSummary = (() => {
    const unit = filters.mode === 'rent' ? 'K' : 'Cr';
    if (filters.budgetMin !== null && filters.budgetMax !== null) {
      return `₹${filters.budgetMin}–${filters.budgetMax} ${unit}`;
    }
    if (filters.budgetMax !== null) {
      return `≤ ₹${filters.budgetMax} ${unit}`;
    }
    if (filters.budgetMin !== null) {
      return `≥ ₹${filters.budgetMin} ${unit}`;
    }
    return 'Budget';
  })();

  const moreCount =
    filters.possession.length +
    (filters.waterlogging !== 'any' ? 1 : 0) +
    (filters.smallestBedroomMinSqft ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0) +
    (filters.activeInventoryOnly ? 1 : 0);

  return (
    <div
      ref={barRef}
      className="relative z-20 shrink-0 border-b border-line bg-surface px-3 py-2.5 sm:px-5"
    >
      {/* Row 1: Search, Buy/Rent, Core Filters, Share Family Board */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Search Input (16px minimum on mobile/coarse pointer to prevent iOS Safari auto-zoom) */}
        <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onUpdateFilters({ query: e.target.value })}
            placeholder="Search society, sector, builder..."
            aria-label="Search Gurgaon societies"
            enterKeyHint="search"
            className="apple-input h-10 w-full pl-9 pr-8 text-base text-ink placeholder:text-muted sm:text-sm"
          />
          {filters.query ? (
            <button
              type="button"
              onClick={() => onUpdateFilters({ query: '' })}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <SegmentedControl<ExplorerMode>
          options={MODE_OPTIONS}
          value={filters.mode}
          onChange={(mode) =>
            onUpdateFilters({
              mode,
              budgetMin: null,
              budgetMax: null,
            })
          }
          ariaLabel="Buy or Rent mode"
          className="shrink-0"
          buttonClassName="px-3.5 py-1.5 text-xs sm:text-sm"
        />

        {/* Desktop & Tablet Filter Popovers */}
        <div className="relative flex items-center gap-1.5">
          {/* Budget Popover Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenPopover((p) => (p === 'budget' ? null : 'budget'))
              }
              aria-expanded={openPopover === 'budget'}
              className={`apple-press inline-flex h-10 select-none items-center gap-1 rounded-xl border px-3 text-xs font-semibold tabular-nums ${
                filters.budgetMin !== null || filters.budgetMax !== null
                  ? 'border-accent bg-soft text-accent'
                  : 'border-line bg-surface text-ink'
              }`}
            >
              <span>{budgetSummary}</span>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {openPopover === 'budget' ? (
              <div className="apple-card sheet-in absolute left-0 top-12 z-40 w-72 p-4 shadow-xl">
                <p className="text-xs font-semibold text-ink">
                  {filters.mode === 'rent'
                    ? 'Monthly Rent Band (₹K/mo)'
                    : 'Purchase Budget Band (₹ Cr)'}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {budgetChips.map((chip) => {
                    const active =
                      filters.budgetMin === chip.min &&
                      filters.budgetMax === chip.max;
                    return (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() =>
                          onUpdateFilters({
                            budgetMin: chip.min,
                            budgetMax: chip.max,
                          })
                        }
                        className={`apple-press rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums ${
                          active
                            ? 'border-accent bg-accent text-white'
                            : 'border-line bg-subtle text-ink'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[11px] text-muted">
                      Min ({filters.mode === 'rent' ? '₹K' : '₹Cr'})
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={filters.mode === 'rent' ? 25 : 0.8}
                      step={filters.mode === 'rent' ? 5 : 0.2}
                      value={filters.budgetMin ?? ''}
                      placeholder={filters.mode === 'rent' ? '25' : '0.8'}
                      onChange={(e) =>
                        onUpdateFilters({
                          budgetMin:
                            e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="apple-input mt-1 h-9 w-full px-2.5 text-base tabular-nums text-ink sm:text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-muted">
                      Max ({filters.mode === 'rent' ? '₹K' : '₹Cr'})
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={filters.mode === 'rent' ? 25 : 0.8}
                      step={filters.mode === 'rent' ? 5 : 0.2}
                      value={filters.budgetMax ?? ''}
                      placeholder="Any"
                      onChange={(e) =>
                        onUpdateFilters({
                          budgetMax:
                            e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="apple-input mt-1 h-9 w-full px-2.5 text-base tabular-nums text-ink sm:text-sm"
                    />
                  </label>
                </div>
              </div>
            ) : null}
          </div>

          {/* BHK Popover Trigger */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setOpenPopover((p) => (p === 'bhk' ? null : 'bhk'))}
              aria-expanded={openPopover === 'bhk'}
              className={`apple-press inline-flex h-10 select-none items-center gap-1 rounded-xl border px-3 text-xs font-semibold tabular-nums ${
                filters.bhk.length > 0
                  ? 'border-accent bg-soft text-accent'
                  : 'border-line bg-surface text-ink'
              }`}
            >
              <span>
                {filters.bhk.length > 0
                  ? `${filters.bhk.join(', ')} BHK`
                  : 'BHK'}
              </span>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {openPopover === 'bhk' ? (
              <div className="apple-card sheet-in absolute left-0 top-12 z-40 w-64 p-4 shadow-xl">
                <p className="text-xs font-semibold text-ink">Select BHK</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {BHK_OPTIONS.map((b: BhkOption) => {
                    const active = filters.bhk.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() =>
                          onUpdateFilters({ bhk: toggleItem(filters.bhk, b) })
                        }
                        className={`apple-press rounded-full border px-3 py-1.5 text-xs font-semibold tabular-nums ${
                          active
                            ? 'border-accent bg-accent text-white'
                            : 'border-line bg-subtle text-ink'
                        }`}
                      >
                        {b} BHK
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Corridor Popover Trigger */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() =>
                setOpenPopover((p) => (p === 'corridor' ? null : 'corridor'))
              }
              aria-expanded={openPopover === 'corridor'}
              className={`apple-press inline-flex h-10 select-none items-center gap-1 rounded-xl border px-3 text-xs font-semibold ${
                filters.corridors.length > 0
                  ? 'border-accent bg-soft text-accent'
                  : 'border-line bg-surface text-ink'
              }`}
            >
              <span>
                {filters.corridors.length > 0
                  ? `Corridors (${filters.corridors.length})`
                  : 'Corridor'}
              </span>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {openPopover === 'corridor' ? (
              <div className="apple-card sheet-in absolute left-0 top-12 z-40 w-72 p-4 shadow-xl">
                <p className="text-xs font-semibold text-ink">
                  Gurgaon Corridors
                </p>
                <div className="mt-2.5 flex flex-col gap-1.5">
                  {CORRIDORS.map((c: Corridor) => {
                    const active = filters.corridors.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          onUpdateFilters({
                            corridors: toggleItem(filters.corridors, c),
                          })
                        }
                        className={`apple-press flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium ${
                          active
                            ? 'border-accent bg-soft text-accent'
                            : 'border-line bg-subtle text-ink'
                        }`}
                      >
                        <span>{c}</span>
                        {active ? <Check className="h-3.5 w-3.5" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* More Filters (includes Mobile BHK + Corridors + Room Size + Possession + Waterlogging + Flags) */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenPopover((p) => (p === 'more' ? null : 'more'))
              }
              aria-expanded={openPopover === 'more'}
              className={`apple-press inline-flex h-10 select-none items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                moreCount > 0
                  ? 'border-accent bg-soft text-accent'
                  : 'border-line bg-surface text-ink'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filters{moreCount > 0 ? ` (${moreCount})` : ''}</span>
            </button>

            {openPopover === 'more' ? (
              <div className="apple-card sheet-in fixed inset-x-3 top-28 z-50 max-h-[75dvh] overflow-y-auto p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink">
                    Gurgaon Reality Filters
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpenPopover(null)}
                    aria-label="Close filters"
                    className="rounded-lg p-1 text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Mobile BHK */}
                <div className="mt-3 sm:hidden">
                  <p className="text-xs font-semibold text-muted">BHK</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {BHK_OPTIONS.map((b) => {
                      const active = filters.bhk.includes(b);
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() =>
                            onUpdateFilters({ bhk: toggleItem(filters.bhk, b) })
                          }
                          className={`apple-press rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${
                            active
                              ? 'border-accent bg-accent text-white'
                              : 'border-line bg-subtle text-ink'
                          }`}
                        >
                          {b} BHK
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mobile Corridors */}
                <div className="mt-3 md:hidden">
                  <p className="text-xs font-semibold text-muted">Corridor</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {CORRIDORS.map((c) => {
                      const active = filters.corridors.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            onUpdateFilters({
                              corridors: toggleItem(filters.corridors, c),
                            })
                          }
                          className={`apple-press rounded-full border px-2.5 py-1 text-xs font-medium ${
                            active
                              ? 'border-accent bg-accent text-white'
                              : 'border-line bg-subtle text-ink'
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Smallest Bedroom Floor */}
                <div className="mt-3">
                  <p className="text-xs font-semibold text-muted">
                    Smallest Bedroom Floor
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[
                      { label: 'Any', val: null },
                      { label: '≥ 100 sq ft', val: 100 },
                      { label: '≥ 120 sq ft', val: 120 },
                      { label: '≥ 140 sq ft', val: 140 },
                    ].map((opt) => {
                      const active = filters.smallestBedroomMinSqft === opt.val;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() =>
                            onUpdateFilters({ smallestBedroomMinSqft: opt.val })
                          }
                          className={`apple-press rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums ${
                            active
                              ? 'border-accent bg-accent text-white'
                              : 'border-line bg-subtle text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Monsoon Waterlogging Risk */}
                <div className="mt-3">
                  <p className="text-xs font-semibold text-muted">
                    Monsoon Waterlogging Tolerance
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(
                      [
                        { value: 'any', label: 'Any' },
                        { value: 'low', label: 'Low Only' },
                        { value: 'low_moderate', label: 'Low + Moderate' },
                      ] as ReadonlyArray<{ value: WaterloggingFilter; label: string }>
                    ).map((opt) => {
                      const active = filters.waterlogging === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            onUpdateFilters({ waterlogging: opt.value })
                          }
                          className={`apple-press rounded-full border px-2.5 py-1 text-xs font-medium ${
                            active
                              ? 'border-accent bg-accent text-white'
                              : 'border-line bg-subtle text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Possession Status */}
                <div className="mt-3">
                  <p className="text-xs font-semibold text-muted">Possession</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {POSSESSION_OPTIONS.map((opt) => {
                      const active = filters.possession.includes(opt.value);
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            onUpdateFilters({
                              possession: toggleItem(filters.possession, opt.value),
                            })
                          }
                          className={`apple-press rounded-full border px-2.5 py-1 text-xs font-medium ${
                            active
                              ? 'border-accent bg-accent text-white'
                              : 'border-line bg-subtle text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Verification & Inventory Toggles */}
                <div className="mt-3 space-y-2 border-t border-line pt-3">
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-ink">
                    <span>Active MoneyEstate Units Only</span>
                    <input
                      type="checkbox"
                      checked={filters.activeInventoryOnly}
                      onChange={(e) =>
                        onUpdateFilters({ activeInventoryOnly: e.target.checked })
                      }
                      className="h-4 w-4 accent-accent"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-ink">
                    <span>MoneyEstate Verified Only</span>
                    <input
                      type="checkbox"
                      checked={filters.verifiedOnly}
                      onChange={(e) =>
                        onUpdateFilters({ verifiedOnly: e.target.checked })
                      }
                      className="h-4 w-4 accent-accent"
                    />
                  </label>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Controls: Share Family Board + Reset */}
        <div className="ml-auto flex items-center gap-1.5">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="apple-press hidden h-10 select-none items-center gap-1 rounded-xl border border-line bg-surface px-3 text-xs font-medium text-muted sm:inline-flex [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onCopyShareLink}
            aria-label="Share Family Board link"
            className="apple-press inline-flex h-10 select-none items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent/40"
          >
            {copiedShareLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span className="text-accent">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span className="hidden sm:inline">Share Board</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Row 2: 6 Commute-First & Reality-First Presets + Sort */}
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <div
          className="flex flex-1 items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ touchAction: 'pan-x' }}
        >
          {presets.map((preset) => {
            const active = filters.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                title={preset.description}
                aria-pressed={active}
                className={`apple-press shrink-0 select-none rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-subtle text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent/40'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <label className="hidden shrink-0 items-center gap-1.5 md:flex">
          <span className="text-xs text-muted">Sort</span>
          <select
            value={filters.sort}
            onChange={(e) =>
              onUpdateFilters({ sort: e.target.value as SortKey })
            }
            aria-label="Sort societies"
            className="apple-input h-8 px-2.5 text-xs font-medium text-ink"
          >
            {SORT_LABELS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
