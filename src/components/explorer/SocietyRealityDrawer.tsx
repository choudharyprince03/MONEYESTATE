import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  GitCompare,
  MessageCircle,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import {
  calculateAllInCost,
  getBedroomVerdict,
  getCarpetEfficiencyPct,
} from '../../lib/explorer/costMath';
import { buildSocietyWhatsAppText } from '../../lib/explorer/whatsappBuilder';
import { buildWhatsAppUrl, formatIndianPrice } from '../../lib/format';
import type { Property } from '../../types/database';
import {
  type ExplorerFilters,
  type ExplorerMode,
  type LeadIntent,
  type SocietyConfig,
  type SocietyWithConfigs,
  type StampDutyBuyerType,
  type WaterloggingRisk,
} from '../../types/explorer';
import { SegmentedControl } from '../ui/SegmentedControl';

export interface SocietyRealityDrawerProps {
  society: SocietyWithConfigs;
  mode: ExplorerMode;
  filters: ExplorerFilters;
  matchedProperties: Property[];
  isShortlisted: boolean;
  isCompared: boolean;
  onBack: () => void;
  onToggleShortlist: (societyId: string) => void;
  onToggleCompare: (societyId: string) => void;
  onOpenLead: (intent: LeadIntent, societyIds: string[]) => void;
}

const WL_BADGE: Record<WaterloggingRisk, { label: string; cls: string }> = {
  low: {
    label: 'Low Risk',
    cls: 'border border-softline bg-soft text-accent',
  },
  moderate: {
    label: 'Moderate Risk',
    cls: 'border border-amber-200 bg-amber-100/90 text-amber-900',
  },
  high: {
    label: 'High Risk',
    cls: 'border border-red-200 bg-red-100 text-red-900',
  },
};

const POSSESSION_LABEL: Record<SocietyWithConfigs['possession_status'], string> = {
  ready_to_move: 'Ready to Move',
  under_construction: 'Under Construction',
  new_launch: 'New Launch',
};

const BUYER_TYPE_OPTIONS: ReadonlyArray<{ value: StampDutyBuyerType; label: string }> = [
  { value: 'female', label: 'Female 5%' },
  { value: 'joint', label: 'Joint 6%' },
  { value: 'male', label: 'Male 7%' },
];

function formatInrCroreOrLakh(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₹0';
  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toFixed(2)} L`;
  }
  return `₹${new Intl.NumberFormat('en-IN').format(Math.round(amount))}`;
}

export function SocietyRealityDrawer({
  society,
  mode,
  filters,
  matchedProperties,
  isShortlisted,
  isCompared,
  onBack,
  onToggleShortlist,
  onToggleCompare,
  onOpenLead,
}: SocietyRealityDrawerProps) {
  const { settings } = useSettings();
  const configs = useMemo(() => society.configs ?? [], [society.configs]);

  const [selectedConfigIdx, setSelectedConfigIdx] = useState(0);
  const [calcMode, setCalcMode] = useState<ExplorerMode>(mode);
  const [buyerType, setBuyerType] = useState<StampDutyBuyerType>('joint');
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRatePct, setInterestRatePct] = useState(8.65);
  const [tenureYears, setTenureYears] = useState(20);
  const [customTicketCr, setCustomTicketCr] = useState<number | null>(null);
  const [copiedRera, setCopiedRera] = useState(false);
  const [copiedFocusUrl, setCopiedFocusUrl] = useState(false);
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const [expandNote, setExpandNote] = useState(false);

  // Reset config & custom ticket when switching societies
  useEffect(() => {
    const preferredIdx = configs.findIndex((c) => c.bhk === 3 || c.bhk === 3.5);
    setSelectedConfigIdx(preferredIdx >= 0 ? preferredIdx : 0);
    setCustomTicketCr(null);
    setShowAllAmenities(false);
    setExpandNote(false);
  }, [society.id, configs]);

  useEffect(() => {
    setCalcMode(mode);
  }, [mode]);

  const activeConfig: SocietyConfig | null = configs[selectedConfigIdx] ?? configs[0] ?? null;

  const midpointCr = useMemo(() => {
    if (!activeConfig) return 2.5;
    return Number(
      (((activeConfig.buy_min_cr + activeConfig.buy_max_cr) / 2)).toFixed(2),
    );
  }, [activeConfig]);

  const ticketPriceCr = customTicketCr ?? midpointCr;

  const costBreakdown = useMemo(() => {
    if (!activeConfig) return null;
    const monthlyRentK = (activeConfig.rent_min_k + activeConfig.rent_max_k) / 2;
    return calculateAllInCost({
      ticketPriceCr,
      superAreaSqft: activeConfig.super_area_sqft,
      maintenancePsf: society.maintenance_psf ?? 0,
      possessionStatus: society.possession_status,
      ocStatus: society.oc_status,
      buyerType,
      downPaymentPct,
      interestRatePct,
      tenureYears,
      monthlyRentK,
    });
  }, [
    activeConfig,
    ticketPriceCr,
    society.maintenance_psf,
    society.possession_status,
    society.oc_status,
    buyerType,
    downPaymentPct,
    interestRatePct,
    tenureYears,
  ]);

  const efficiencyPct = activeConfig
    ? getCarpetEfficiencyPct(activeConfig, society)
    : society.carpet_efficiency_pct;

  const roomVerdict = activeConfig
    ? getBedroomVerdict(activeConfig.smallest_bedroom_sqft)
    : null;

  const wl = WL_BADGE[society.waterlogging_risk];

  const whatsappPhone = settings.whatsapp || settings.phone || '919811000000';
  const whatsappHref = useMemo(() => {
    const text = buildSocietyWhatsAppText(
      society,
      activeConfig,
      filters,
      window.location.href,
    );
    return buildWhatsAppUrl(whatsappPhone, text);
  }, [society, activeConfig, filters, whatsappPhone]);

  const handleCopyRera = () => {
    if (!society.hrera_id) return;
    void navigator.clipboard?.writeText(society.hrera_id);
    setCopiedRera(true);
    window.setTimeout(() => setCopiedRera(false), 1800);
  };

  const handleShareSociety = () => {
    void navigator.clipboard?.writeText(window.location.href);
    setCopiedFocusUrl(true);
    window.setTimeout(() => setCopiedFocusUrl(false), 1800);
  };

  const visibleAmenities = showAllAmenities
    ? society.amenities
    : society.amenities.slice(0, 6);

  return (
    <div className="flex h-full flex-col bg-surface text-ink">
      {/* Top Sticky Action Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
        <button
          type="button"
          onClick={onBack}
          className="apple-press inline-flex min-h-[38px] select-none items-center gap-1.5 rounded-xl border border-line bg-subtle px-3 text-xs font-semibold text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent/40"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShareSociety}
            aria-label="Copy link to this society"
            className="apple-press inline-flex h-9 select-none items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-medium text-ink"
          >
            {copiedFocusUrl ? (
              <>
                <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span className="text-accent">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                <span>Share</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleCompare(society.id)}
            aria-pressed={isCompared}
            className={`apple-press inline-flex h-9 select-none items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold ${
              isCompared
                ? 'border-accent bg-soft text-accent'
                : 'border-line bg-surface text-ink'
            }`}
          >
            <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isCompared ? 'Compared' : 'Compare'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleShortlist(society.id)}
            aria-pressed={isShortlisted}
            className={`apple-press inline-flex h-9 select-none items-center gap-1 rounded-xl border px-3 text-xs font-semibold ${
              isShortlisted
                ? 'border-accent bg-accent text-white'
                : 'border-line bg-surface text-ink'
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${isShortlisted ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{isShortlisted ? 'Saved' : 'Shortlist'}</span>
          </button>
        </div>
      </div>

      {/* Scrollable 5-Block Reality Card Body */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
        {/* BLOCK 1: Identity, Trust & Live MoneyEstate Listings Cross-Link */}
        <section aria-label="Society overview">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink">
              {POSSESSION_LABEL[society.possession_status]}
            </span>
            {society.moneyestate_verified ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-softline bg-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                <span>MoneyEstate Verified</span>
              </span>
            ) : null}
          </div>

          <h2 className="mt-2 font-display text-3xl font-normal leading-tight text-ink">
            {society.name}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {society.builder} · {society.sector}, {society.corridor}
            {society.year_built ? ` · Built ${society.year_built}` : ''}
            {society.total_acres ? ` · ${society.total_acres} acres` : ''}
            {society.total_units ? ` · ${society.total_units} units` : ''}
          </p>

          {society.has_active_inventory ? (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-softline bg-soft px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-accent">
                  {society.active_units_count > 0
                    ? `${society.active_units_count} verified unit${society.active_units_count === 1 ? '' : 's'} with MoneyEstate Desk`
                    : 'Active units available via MoneyEstate Desk'}
                </p>
                <p className="text-[11px] text-muted">
                  Direct owner &amp; off-market options
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLead('off_market', [society.id])}
                className="btn btn--primary min-h-[36px] shrink-0 px-3 text-xs"
              >
                Floor Plans
              </button>
            </div>
          ) : null}

          {/* Cross-linked Published MoneyEstate Listings */}
          {matchedProperties.length > 0 ? (
            <div className="mt-3 space-y-2">
              <p className="text-xs font-semibold text-ink">
                Live MoneyEstate Listings Nearby
              </p>
              {matchedProperties.slice(0, 2).map((prop) => (
                <Link
                  key={prop.id}
                  to={`/property/${prop.slug}`}
                  className="apple-card apple-card-press flex items-center justify-between gap-3 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      {prop.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted">
                      {prop.sector} · {formatIndianPrice(prop.price_amount, prop.transaction_type)}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                </Link>
              ))}
            </div>
          ) : null}
        </section>

        {/* BLOCK 2: Configuration Switcher & Bedroom Reality Check */}
        <section className="apple-card p-4" aria-label="Configurations and room sizes">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink">
              Configuration &amp; Room Reality
            </h3>
            {efficiencyPct !== null ? (
              <span className="text-xs font-semibold tabular-nums text-accent">
                {efficiencyPct}% Carpet Ratio
              </span>
            ) : null}
          </div>

          {configs.length > 0 && activeConfig ? (
            <>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {configs.map((cfg, idx) => {
                  const active = idx === selectedConfigIdx;
                  return (
                    <button
                      key={`${cfg.bhk}-${cfg.super_area_sqft}`}
                      type="button"
                      onClick={() => {
                        setSelectedConfigIdx(idx);
                        setCustomTicketCr(null);
                      }}
                      aria-pressed={active}
                      className={`apple-press rounded-full border px-3 py-1 text-xs font-semibold tabular-nums ${
                        active
                          ? 'border-accent bg-accent text-white'
                          : 'border-line bg-subtle text-ink'
                      }`}
                    >
                      {cfg.bhk} BHK · {cfg.super_area_sqft} sf
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-xs tabular-nums">
                <div className="rounded-xl border border-line bg-subtle p-2.5">
                  <p className="text-[11px] text-muted">Super Area</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">
                    {new Intl.NumberFormat('en-IN').format(activeConfig.super_area_sqft)} sq ft
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-subtle p-2.5">
                  <p className="text-[11px] text-muted">Carpet Area</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">
                    {new Intl.NumberFormat('en-IN').format(activeConfig.carpet_area_sqft)} sq ft
                  </p>
                </div>
              </div>

              {/* Carpet efficiency bar */}
              {efficiencyPct !== null ? (
                <div className="mt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${Math.min(100, Math.max(0, efficiencyPct))}%` }}
                    />
                  </div>
                </div>
              ) : null}

              {/* Smallest Bedroom Reality Badge */}
              {roomVerdict ? (
                <div
                  className={`mt-3 rounded-xl border p-3 ${
                    roomVerdict.tier === 'compact'
                      ? 'border-amber-200 bg-amber-100/90 text-amber-900'
                      : 'border-softline bg-soft text-ink'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums">
                    <span>
                      Smallest Bedroom: {activeConfig.smallest_bedroom_sqft} sq ft (
                      {activeConfig.smallest_bedroom_dims})
                    </span>
                    <span className="text-[11px] uppercase tracking-wide">
                      {roomVerdict.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs opacity-90">{roomVerdict.summary}</p>
                </div>
              ) : null}
            </>
          ) : (
            <p className="mt-2 text-xs text-muted">
              Configuration details &amp; floor plans on request via MoneyEstate Desk.
            </p>
          )}
        </section>

        {/* BLOCK 3: True All-In Cost / EMI & Rent-Yield Calculator */}
        {activeConfig && costBreakdown ? (
          <section className="apple-card p-4" aria-label="True all-in cost calculator">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                True All-In Cost &amp; Yield
              </h3>
              <SegmentedControl<ExplorerMode>
                options={[
                  { value: 'buy', label: 'Buy' },
                  { value: 'rent', label: 'Rent & Yield' },
                ]}
                value={calcMode}
                onChange={setCalcMode}
                ariaLabel="Calculator mode"
                buttonClassName="px-2.5 py-1 text-xs"
              />
            </div>

            {calcMode === 'buy' ? (
              <div className="mt-3.5 space-y-3">
                {/* Ticket Slider */}
                <div>
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-muted">Assumed Ticket</span>
                    <span className="font-semibold text-ink">
                      ₹{ticketPriceCr.toFixed(2)} Cr (₹
                      {new Intl.NumberFormat('en-IN').format(
                        activeConfig.price_psf_median,
                      )}
                      /sf)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={Math.max(0.5, Number((activeConfig.buy_min_cr * 0.9).toFixed(2)))}
                    max={Number((activeConfig.buy_max_cr * 1.1).toFixed(2))}
                    step={0.05}
                    value={ticketPriceCr}
                    onChange={(e) => setCustomTicketCr(Number(e.target.value))}
                    aria-label="Assumed property price in crores"
                    className="mt-1.5 w-full accent-accent"
                  />
                </div>

                {/* Haryana Stamp Duty Buyer Type */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span>Haryana Stamp Duty</span>
                    <span>Urban Gurugram (MCG) rates</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {BUYER_TYPE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setBuyerType(opt.value)}
                        className={`apple-press rounded-xl border py-1.5 text-xs font-medium tabular-nums ${
                          buyerType === opt.value
                            ? 'border-accent bg-accent text-white'
                            : 'border-line bg-subtle text-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Loan Assumptions */}
                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="text-[11px] text-muted">Down %</span>
                    <input
                      type="number"
                      min={10}
                      max={90}
                      value={downPaymentPct}
                      onChange={(e) =>
                        setDownPaymentPct(
                          Math.min(90, Math.max(10, Number(e.target.value) || 20)),
                        )
                      }
                      className="apple-input mt-1 h-9 w-full px-2 text-base tabular-nums text-ink sm:text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-muted">Rate %</span>
                    <input
                      type="number"
                      step={0.1}
                      min={6}
                      max={15}
                      value={interestRatePct}
                      onChange={(e) =>
                        setInterestRatePct(
                          Math.min(15, Math.max(6, Number(e.target.value) || 8.65)),
                        )
                      }
                      className="apple-input mt-1 h-9 w-full px-2 text-base tabular-nums text-ink sm:text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-muted">Tenure (Yr)</span>
                    <input
                      type="number"
                      min={5}
                      max={30}
                      value={tenureYears}
                      onChange={(e) =>
                        setTenureYears(
                          Math.min(30, Math.max(5, Number(e.target.value) || 20)),
                        )
                      }
                      className="apple-input mt-1 h-9 w-full px-2 text-base tabular-nums text-ink sm:text-xs"
                    />
                  </label>
                </div>

                {/* Cost Output Summary */}
                <div className="space-y-1.5 rounded-xl border border-line bg-subtle p-3 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-muted">
                      Stamp Duty ({Math.round(costBreakdown.stampDutyPct * 100)}%) + Reg.
                    </span>
                    <span className="font-medium text-ink">
                      {formatInrCroreOrLakh(
                        costBreakdown.stampDutyInr + costBreakdown.registrationInr,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">
                      Est. GST ({Math.round(costBreakdown.estGstPct * 100)}%)
                    </span>
                    <span className="font-medium text-ink">
                      {costBreakdown.estGstInr > 0
                        ? formatInrCroreOrLakh(costBreakdown.estGstInr)
                        : '₹0 (OC Received)'}
                    </span>
                  </div>
                  {costBreakdown.ocWarning ? (
                    <p className="text-[11px] text-amber-800 dark:text-amber-200">
                      {costBreakdown.gstNote}
                    </p>
                  ) : null}
                  <div className="flex justify-between border-t border-line pt-1.5 text-sm font-bold text-ink">
                    <span>True All-In Cost</span>
                    <span>{formatInrCroreOrLakh(costBreakdown.totalAllInCostInr)}</span>
                  </div>
                  <div className="flex justify-between pt-1 text-muted">
                    <span>Monthly EMI + Maint.</span>
                    <span className="font-semibold text-ink">
                      {formatInrCroreOrLakh(costBreakdown.totalMonthlyOutflowInr)} / mo
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3.5 space-y-2 rounded-xl border border-line bg-subtle p-3 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-muted">Indicative Monthly Rent</span>
                  <span className="font-semibold text-ink">
                    ₹{activeConfig.rent_min_k}K – ₹{activeConfig.rent_max_k}K / mo
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Monthly Maintenance</span>
                  <span className="font-medium text-ink">
                    {formatInrCroreOrLakh(costBreakdown.monthlyMaintenanceInr)} / mo
                  </span>
                </div>
                <div className="flex justify-between border-t border-line pt-2">
                  <span className="text-muted">Gross Rent Yield</span>
                  <span className="font-semibold text-ink">
                    {costBreakdown.grossRentYieldPct.toFixed(2)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-ink">Net Yield (Post-Maint.)</span>
                  <span className="font-bold text-accent">
                    {costBreakdown.netRentYieldPct.toFixed(2)}%
                  </span>
                </div>
              </div>
            )}

            <p className="mt-2.5 text-[11px] text-muted">
              Indicative 2025–26 band — verify live quotes with MoneyEstate Desk.
            </p>
          </section>
        ) : null}

        {/* BLOCK 4: Gurgaon Ground-Truth Matrix */}
        <section className="apple-card space-y-3 p-4" aria-label="Gurgaon ground truth">
          <h3 className="text-sm font-semibold text-ink">
            Gurgaon Ground-Truth Matrix
          </h3>

          {/* Regulatory & HRERA */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-subtle p-3 text-xs">
            <div className="min-w-0">
              <p className="text-[11px] text-muted">
                HRERA ({society.hrera_status.replace(/_/g, ' ')}) · OC:{' '}
                {society.oc_status.replace(/_/g, ' ')}
              </p>
              <p className="mt-0.5 truncate font-medium text-ink">
                {society.hrera_id
                  ? society.hrera_id
                  : society.hrera_status === 'exempt_pre_rera'
                    ? 'Exempt (Pre-RERA completion)'
                    : 'Registered — verify tower HRERA via MoneyEstate Desk'}
              </p>
            </div>
            {society.hrera_id ? (
              <button
                type="button"
                onClick={handleCopyRera}
                className="apple-press inline-flex shrink-0 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink"
              >
                {copiedRera ? (
                  <Check className="h-3 w-3 text-accent" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3 text-muted" aria-hidden="true" />
                )}
                <span>{copiedRera ? 'Copied' : 'Copy'}</span>
              </button>
            ) : null}
          </div>

          {/* Waterlogging & AQI */}
          <div className="space-y-2 text-xs">
            <div className="flex items-start justify-between gap-2">
              <span className="font-medium text-muted">Monsoon Waterlogging</span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${wl.cls}`}>
                {wl.label}
              </span>
            </div>
            <p className="text-ink">{society.waterlogging_note}</p>

            <div className="border-t border-line pt-2">
              <span className="font-medium text-muted">Air &amp; Micro-Climate</span>
              <p className="mt-0.5 text-ink">{society.aqi_zone_note}</p>
            </div>
          </div>

          {/* 5 Commute Times */}
          <div className="border-t border-line pt-3">
            <p className="text-xs font-medium text-muted">
              Peak Commute Estimates
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs tabular-nums sm:grid-cols-5">
              {[
                { label: 'Cyber City', mins: society.commute_mins.cyber_city },
                { label: 'GCR', mins: society.commute_mins.golf_course_rd },
                { label: 'Rapid Metro', mins: society.commute_mins.rapid_metro },
                { label: 'Airport', mins: society.commute_mins.igi_airport },
                { label: 'NH-48', mins: society.commute_mins.nh48 },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-line bg-subtle px-2 py-2"
                >
                  <p className="text-[10px] text-muted">{item.label}</p>
                  <p className="mt-0.5 font-semibold text-ink">{item.mins}m</p>
                </div>
              ))}
            </div>
          </div>

          {/* Highlights & Amenities */}
          {society.highlights.length > 0 ? (
            <ul className="list-disc space-y-1 border-t border-line pl-4 pt-3 text-xs text-ink">
              {society.highlights.slice(0, 4).map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          ) : null}

          {society.amenities.length > 0 ? (
            <div className="border-t border-line pt-3">
              <div className="flex flex-wrap gap-1.5">
                {visibleAmenities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[11px] text-muted"
                  >
                    {a}
                  </span>
                ))}
              </div>
              {society.amenities.length > 6 ? (
                <button
                  type="button"
                  onClick={() => setShowAllAmenities((v) => !v)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent"
                >
                  {showAllAmenities ? (
                    <>
                      <span>Show fewer</span>
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>+{society.amenities.length - 6} amenities</span>
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* BLOCK 5: MoneyEstate Desk Take */}
        {society.broker_note ? (
          <section
            className="rounded-2xl border border-softline bg-soft p-4"
            aria-label="MoneyEstate Desk Take"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-accent">
                MoneyEstate Desk Take
              </h3>
              {society.updated_at ? (
                <span className="text-[11px] tabular-nums text-muted">
                  {new Date(society.updated_at).toLocaleDateString('en-IN', {
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              ) : null}
            </div>
            <p
              className={`mt-1.5 text-sm leading-relaxed text-ink ${
                expandNote ? '' : 'line-clamp-4'
              }`}
            >
              {society.broker_note}
            </p>
            {society.broker_note.length > 180 ? (
              <button
                type="button"
                onClick={() => setExpandNote((v) => !v)}
                className="mt-1.5 text-xs font-semibold text-accent"
              >
                {expandNote ? 'Show less' : 'Read full note'}
              </button>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* Sticky Bottom Conversion Bar */}
      <div
        className="apple-glass-bar flex shrink-0 items-center gap-2 px-4 py-3"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={() => onOpenLead('price_sheet', [society.id])}
          className="btn btn--secondary min-h-[44px] flex-1 px-3 text-xs"
        >
          Floor Plans / Visit
        </button>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--primary min-h-[44px] flex-1 px-3 text-xs"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>WhatsApp Desk</span>
        </a>
      </div>
    </div>
  );
}
