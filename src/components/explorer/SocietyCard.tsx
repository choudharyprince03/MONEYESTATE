import { Bookmark, Clock, GitCompare, ShieldCheck } from 'lucide-react';
import type {
  ExplorerMode,
  SocietyConfig,
  SocietyWithConfigs,
  WaterloggingRisk,
} from '../../types/explorer';

export interface SocietyCardProps {
  society: SocietyWithConfigs;
  matchingConfigs?: SocietyConfig[];
  mode: ExplorerMode;
  isFocused: boolean;
  isShortlisted: boolean;
  isCompared: boolean;
  onSelect: (societyId: string) => void;
  onToggleShortlist: (societyId: string) => void;
  onToggleCompare: (societyId: string) => void;
}

const WATERLOGGING_STYLES: Record<WaterloggingRisk, { label: string; cls: string }> = {
  low: {
    label: 'Low WL',
    cls: 'border border-softline bg-soft text-accent',
  },
  moderate: {
    label: 'Mod WL',
    cls: 'border border-amber-200 bg-amber-100/90 text-amber-900',
  },
  high: {
    label: 'High WL',
    cls: 'border border-red-200 bg-red-100 text-red-900',
  },
};

function summarizePrice(configs: SocietyConfig[], mode: ExplorerMode): string {
  if (configs.length === 0) return 'Price on Request';
  if (mode === 'rent') {
    const mins = configs.map((c) => c.rent_min_k).filter((n) => n > 0);
    const maxs = configs.map((c) => c.rent_max_k).filter((n) => n > 0);
    if (mins.length === 0) return 'Rent on Request';
    const minK = Math.min(...mins);
    const maxK = Math.max(...maxs);
    const fmt = (k: number) =>
      k >= 100 ? `₹${(k / 100).toFixed(1).replace(/\.0$/, '')}L` : `₹${Math.round(k)}K`;
    return minK === maxK ? `${fmt(minK)}/mo` : `${fmt(minK)}–${fmt(maxK)}/mo`;
  }

  const mins = configs.map((c) => c.buy_min_cr).filter((n) => n > 0);
  const maxs = configs.map((c) => c.buy_max_cr).filter((n) => n > 0);
  if (mins.length === 0) return 'Price on Request';
  const minCr = Math.min(...mins);
  const maxCr = Math.max(...maxs);
  const fmt = (c: number) => `₹${c.toFixed(1).replace(/\.0$/, '')}`;
  return minCr === maxCr ? `${fmt(minCr)} Cr` : `${fmt(minCr)}–${fmt(maxCr)} Cr`;
}

export function SocietyCard({
  society,
  matchingConfigs,
  mode,
  isFocused,
  isShortlisted,
  isCompared,
  onSelect,
  onToggleShortlist,
  onToggleCompare,
}: SocietyCardProps) {
  const allConfigs = society.configs ?? [];
  const pool =
    matchingConfigs && matchingConfigs.length > 0 ? matchingConfigs : allConfigs;
  const priceText = summarizePrice(pool, mode);
  const bhkList = Array.from(new Set(pool.map((c) => c.bhk))).sort(
    (a, b) => a - b,
  );

  const roomSizes = pool
    .map((c) => c.smallest_bedroom_sqft)
    .filter((n) => Number.isFinite(n) && n > 0);
  const minRoomSqft = roomSizes.length > 0 ? Math.min(...roomSizes) : null;
  const maxRoomSqft = roomSizes.length > 0 ? Math.max(...roomSizes) : null;
  const singleRoomConfig =
    minRoomSqft !== null && minRoomSqft === maxRoomSqft
      ? pool.find((c) => c.smallest_bedroom_sqft === minRoomSqft)
      : undefined;

  const wl = WATERLOGGING_STYLES[society.waterlogging_risk];

  return (
    <article
      className={`apple-card apple-card-press relative p-4 transition-colors ${
        isFocused
          ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface'
          : ''
      }`}
    >
      {/* Card Top: Identity & Shortlist/Compare Actions */}
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelect(society.id)}
          className="min-w-0 flex-1 text-left focus:outline-none"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {society.has_active_inventory ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                {society.active_units_count > 0
                  ? `${society.active_units_count} Active Unit${society.active_units_count === 1 ? '' : 's'}`
                  : 'Active Units'}
              </span>
            ) : null}
            {society.moneyestate_verified ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-softline bg-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                <span>Verified</span>
              </span>
            ) : null}
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-base font-semibold leading-snug text-ink">
            {society.name}
          </h3>
          <p className="mt-0.5 truncate text-xs text-muted">
            {society.sector} · {society.corridor}
          </p>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleCompare(society.id)}
            aria-label={isCompared ? `Remove ${society.name} from compare` : `Compare ${society.name}`}
            aria-pressed={isCompared}
            title={isCompared ? 'In Compare' : 'Add to Compare'}
            className={`apple-press inline-flex h-9 w-9 select-none items-center justify-center rounded-xl border text-xs transition-colors ${
              isCompared
                ? 'border-accent bg-soft text-accent'
                : 'border-line bg-surface text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
            }`}
          >
            <GitCompare className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onToggleShortlist(society.id)}
            aria-label={isShortlisted ? `Remove ${society.name} from shortlist` : `Shortlist ${society.name}`}
            aria-pressed={isShortlisted}
            title={isShortlisted ? 'Shortlisted' : 'Shortlist society'}
            className={`apple-press inline-flex h-9 w-9 select-none items-center justify-center rounded-xl border transition-colors ${
              isShortlisted
                ? 'border-accent bg-accent text-white'
                : 'border-line bg-surface text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isShortlisted ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Price & Specs */}
      <button
        type="button"
        onClick={() => onSelect(society.id)}
        className="mt-3 block w-full text-left focus:outline-none"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-base font-bold tabular-nums text-ink">
            {priceText}
          </span>
          {bhkList.length > 0 ? (
            <span className="text-xs font-medium tabular-nums text-muted">
              {bhkList.join(' / ')} BHK
            </span>
          ) : null}
        </div>

        {/* Reality Signals Row */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
          {minRoomSqft !== null && maxRoomSqft !== null ? (
            <span className="rounded-md border border-line bg-subtle px-2 py-0.5 tabular-nums text-ink">
              {minRoomSqft === maxRoomSqft && singleRoomConfig
                ? `Min room ${minRoomSqft} sq ft (${singleRoomConfig.smallest_bedroom_dims})`
                : `Min room ${minRoomSqft}–${maxRoomSqft} sq ft`}
            </span>
          ) : null}

          <span className={`rounded-md px-2 py-0.5 ${wl.cls}`}>
            {wl.label}
          </span>

          <span className="inline-flex items-center gap-1 rounded-md border border-line bg-subtle px-2 py-0.5 tabular-nums text-muted">
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>{society.commute_mins.cyber_city}m Cyber City</span>
          </span>
        </div>
      </button>
    </article>
  );
}
