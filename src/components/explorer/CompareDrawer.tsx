import { useEffect } from 'react';
import { Award, MessageCircle, Trash2, X } from 'lucide-react';
import { getCarpetEfficiencyPct } from '../../lib/explorer/costMath';
import type {
  ExplorerMode,
  SocietyConfig,
  SocietyWithConfigs,
  WaterloggingRisk,
} from '../../types/explorer';

export interface CompareDrawerProps {
  societies: SocietyWithConfigs[];
  mode: ExplorerMode;
  onClose: () => void;
  onRemove: (societyId: string) => void;
  onSelectSociety: (societyId: string) => void;
  onBookCombinedVisit: (societyIds: string[]) => void;
  onWhatsAppCompare: (societies: SocietyWithConfigs[]) => void;
}

const WL_RANK: Record<WaterloggingRisk, number> = {
  low: 0,
  moderate: 1,
  high: 2,
};

const POSSESSION_LABEL: Record<SocietyWithConfigs['possession_status'], string> = {
  ready_to_move: 'Ready to Move',
  under_construction: 'Under Construction',
  new_launch: 'New Launch',
};

function primaryConfig(society: SocietyWithConfigs): SocietyConfig | null {
  const configs = society.configs ?? [];
  if (configs.length === 0) return null;
  return (
    configs.find((c) => c.bhk === 3 || c.bhk === 3.5) ??
    configs[0]
  );
}

function BestPill() {
  return (
    <span className="ml-1.5 inline-flex items-center gap-0.5 rounded-full border border-softline bg-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent">
      <Award className="h-2.5 w-2.5" aria-hidden="true" />
      <span>Best</span>
    </span>
  );
}

export function CompareDrawer({
  societies,
  mode,
  onClose,
  onRemove,
  onSelectSociety,
  onBookCombinedVisit,
  onWhatsAppCompare,
}: CompareDrawerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (societies.length < 2) {
    return null;
  }

  const cols = societies.slice(0, 3).map((s) => {
    const cfg = primaryConfig(s);
    const efficiency = cfg ? getCarpetEfficiencyPct(cfg, s) : s.carpet_efficiency_pct;
    return { society: s, cfg, efficiency };
  });

  // Compute winners per metric
  const psfVals = cols
    .map((c) => c.cfg?.price_psf_median ?? Infinity)
    .filter((n) => Number.isFinite(n) && n > 0);
  const bestPsf = psfVals.length > 0 ? Math.min(...psfVals) : null;

  const roomVals = cols
    .map((c) => c.cfg?.smallest_bedroom_sqft ?? 0)
    .filter((n) => n > 0);
  const bestRoom = roomVals.length > 0 ? Math.max(...roomVals) : null;

  const effVals = cols
    .map((c) => c.efficiency ?? 0)
    .filter((n) => n > 0);
  const bestEff = effVals.length > 0 ? Math.max(...effVals) : null;

  const yieldVals = cols
    .map((c) => c.cfg?.rent_yield_pct ?? 0)
    .filter((n) => n > 0);
  const bestYield = yieldVals.length > 0 ? Math.max(...yieldVals) : null;

  const bestWlRank = Math.min(
    ...cols.map((c) => WL_RANK[c.society.waterlogging_risk]),
  );

  const bestCommute = Math.min(
    ...cols.map((c) => c.society.commute_mins.cyber_city),
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compare Gurgaon societies"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="apple-card dialog-in flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-b-none sm:rounded-2xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-normal text-ink">
              Compare <em className="t-em">societies</em>
            </h2>
            <p className="text-xs text-muted">
              Side-by-side comparison using primary 3 BHK / lead configuration
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close compare drawer"
            className="apple-press inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-subtle text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Comparison Table */}
        <div className="min-h-0 flex-1 overflow-auto px-5 py-4">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line">
                <th className="w-40 py-3 pr-3 font-semibold text-muted">
                  Metric
                </th>
                {cols.map(({ society }) => (
                  <th key={society.id} className="min-w-[160px] px-3 py-3 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSociety(society.id);
                          onClose();
                        }}
                        className="text-left text-sm font-semibold text-ink underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                      >
                        {society.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(society.id)}
                        aria-label={`Remove ${society.name}`}
                        className="rounded-lg p-1 text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-0.5 font-normal text-muted">
                      {society.sector} · {society.corridor}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums">
              <tr>
                <td className="py-3 pr-3 font-medium text-muted">
                  {mode === 'rent' ? 'Indicative Rent' : 'Indicative Ticket'}
                </td>
                {cols.map(({ society, cfg }) => (
                  <td key={society.id} className="px-3 py-3 font-semibold text-ink">
                    {!cfg ? (
                      'Price on Request'
                    ) : mode === 'rent' ? (
                      `₹${cfg.rent_min_k}–${cfg.rent_max_k}K / mo (${cfg.bhk} BHK)`
                    ) : (
                      `₹${cfg.buy_min_cr.toFixed(1)}–${cfg.buy_max_cr.toFixed(1)} Cr (${cfg.bhk} BHK)`
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pr-3 font-medium text-muted">Median ₹ / sq ft</td>
                {cols.map(({ society, cfg }) => (
                  <td key={society.id} className="px-3 py-3 text-ink">
                    {cfg ? (
                      <span>
                        ₹{new Intl.NumberFormat('en-IN').format(cfg.price_psf_median)}
                        {bestPsf === cfg.price_psf_median ? <BestPill /> : null}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pr-3 font-medium text-muted">Smallest Bedroom</td>
                {cols.map(({ society, cfg }) => (
                  <td key={society.id} className="px-3 py-3 text-ink">
                    {cfg ? (
                      <span>
                        {cfg.smallest_bedroom_sqft} sq ft ({cfg.smallest_bedroom_dims})
                        {bestRoom === cfg.smallest_bedroom_sqft ? <BestPill /> : null}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pr-3 font-medium text-muted">Carpet Efficiency</td>
                {cols.map(({ society, cfg, efficiency }) => (
                  <td key={society.id} className="px-3 py-3 text-ink">
                    {efficiency !== null ? (
                      <span>
                        {efficiency}%
                        {cfg ? (
                          <span className="ml-1 text-muted">
                            ({cfg.carpet_area_sqft}/{cfg.super_area_sqft})
                          </span>
                        ) : null}
                        {bestEff === efficiency ? <BestPill /> : null}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pr-3 font-medium text-muted">Rent Yield &amp; Maint.</td>
                {cols.map(({ society, cfg }) => (
                  <td key={society.id} className="px-3 py-3 text-ink">
                    {cfg ? (
                      <span>
                        {cfg.rent_yield_pct.toFixed(1)}%
                        {society.maintenance_psf ? (
                          <span className="ml-1 text-muted">
                            · ₹{society.maintenance_psf}/sf
                          </span>
                        ) : null}
                        {bestYield === cfg.rent_yield_pct ? <BestPill /> : null}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pr-3 font-medium text-muted">Monsoon Risk</td>
                {cols.map(({ society }) => (
                  <td key={society.id} className="px-3 py-3 text-ink">
                    <span className="capitalize">{society.waterlogging_risk}</span>
                    {WL_RANK[society.waterlogging_risk] === bestWlRank ? (
                      <BestPill />
                    ) : null}
                    <p className="mt-0.5 font-normal text-muted">
                      {society.waterlogging_note}
                    </p>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pr-3 font-medium text-muted">Cyber City Commute</td>
                {cols.map(({ society }) => (
                  <td key={society.id} className="px-3 py-3 text-ink">
                    {society.commute_mins.cyber_city} mins
                    {society.commute_mins.cyber_city === bestCommute ? (
                      <BestPill />
                    ) : null}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pr-3 font-medium text-muted">Possession &amp; HRERA</td>
                {cols.map(({ society }) => (
                  <td key={society.id} className="px-3 py-3 text-ink">
                    <p className="font-medium">
                      {POSSESSION_LABEL[society.possession_status]}
                      {society.year_built ? ` (${society.year_built})` : ''}
                    </p>
                    <p className="mt-0.5 text-muted">
                      OC: {society.oc_status.replace(/_/g, ' ')} ·{' '}
                      {society.hrera_id
                        ? society.hrera_id
                        : society.hrera_status === 'exempt_pre_rera'
                          ? 'Pre-RERA'
                          : 'Registered — verify via Desk'}
                    </p>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="py-3 pr-3 font-medium text-muted">MoneyEstate Desk</td>
                {cols.map(({ society }) => (
                  <td key={society.id} className="px-3 py-3 text-ink">
                    {society.has_active_inventory ? (
                      <span className="mb-1 inline-block rounded-full bg-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                        {society.active_units_count} Active Unit
                        {society.active_units_count === 1 ? '' : 's'}
                      </span>
                    ) : null}
                    <p className="line-clamp-3 font-normal text-muted">
                      {society.broker_note}
                    </p>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-subtle px-5 py-3.5">
          <p className="text-xs text-muted">
            Indicative 2025–26 band — verify live quotes with MoneyEstate Desk.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onWhatsAppCompare(societies)}
              className="btn btn--secondary min-h-[40px] px-4 text-xs"
            >
              <MessageCircle className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>WhatsApp Comparison</span>
            </button>
            <button
              type="button"
              onClick={() => onBookCombinedVisit(societies.map((s) => s.id))}
              className="btn btn--primary min-h-[40px] px-4 text-xs"
            >
              Book Combined Site Visit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
