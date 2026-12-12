import { useEffect, useState } from 'react';
import { Loader2, MapPin, Plus, Trash2 } from 'lucide-react';
import {
  createSocietyAdmin,
  type NewSocietyConfigInput,
  type NewSocietyInput,
} from '../../lib/explorer/explorerApi';
import {
  BHK_OPTIONS,
  CORRIDORS,
  type BhkOption,
  type Corridor,
  type HreraStatus,
  type OcStatus,
  type PossessionStatus,
  type SocietyWithConfigs,
  type WaterloggingRisk,
} from '../../types/explorer';
import { FluidSheetModal } from '../ui/FluidSheetModal';

interface SocietyFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (created: SocietyWithConfigs) => void;
}

interface ConfigDraft {
  key: string;
  bhk: BhkOption;
  super_area_sqft: string;
  carpet_area_sqft: string;
  smallest_bedroom_sqft: string;
  smallest_bedroom_dims: string;
  buy_min_cr: string;
  buy_max_cr: string;
  price_psf_median: string;
  rent_min_k: string;
  rent_max_k: string;
  rent_yield_pct: string;
}

const CORRIDOR_DEFAULTS: Record<
  Corridor,
  {
    lat: number;
    lng: number;
    commute: {
      cyber_city: number;
      golf_course_rd: number;
      rapid_metro: number;
      igi_airport: number;
      nh48: number;
    };
  }
> = {
  'Golf Course Road': {
    lat: 28.451,
    lng: 77.098,
    commute: { cyber_city: 12, golf_course_rd: 2, rapid_metro: 4, igi_airport: 24, nh48: 14 },
  },
  'Golf Course Extension Road': {
    lat: 28.409,
    lng: 77.078,
    commute: { cyber_city: 24, golf_course_rd: 10, rapid_metro: 12, igi_airport: 34, nh48: 18 },
  },
  'Dwarka Expressway': {
    lat: 28.498,
    lng: 76.995,
    commute: { cyber_city: 22, golf_course_rd: 30, rapid_metro: 24, igi_airport: 18, nh48: 10 },
  },
  'Sohna Road': {
    lat: 28.414,
    lng: 77.043,
    commute: { cyber_city: 22, golf_course_rd: 14, rapid_metro: 16, igi_airport: 30, nh48: 10 },
  },
  SPR: {
    lat: 28.404,
    lng: 77.028,
    commute: { cyber_city: 24, golf_course_rd: 14, rapid_metro: 16, igi_airport: 28, nh48: 8 },
  },
  'New Gurgaon': {
    lat: 28.396,
    lng: 76.942,
    commute: { cyber_city: 30, golf_course_rd: 32, rapid_metro: 30, igi_airport: 32, nh48: 6 },
  },
};

function slugifySocietyId(name: string, sector: string): string {
  const combined = `${name} ${sector}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
  return combined.slice(0, 80);
}

function parseCoordsInput(raw: string): { lat: number; lng: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Google Maps @lat,lng or !3dlat!4dlng or plain "lat, lng"
  const atMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return { lat: Number(atMatch[1]), lng: Number(atMatch[2]) };
  }
  const dMatch = trimmed.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (dMatch) {
    return { lat: Number(dMatch[1]), lng: Number(dMatch[2]) };
  }
  const pairMatch = trimmed.match(/(-?\d+\.\d+)\s*[,\s]\s*(-?\d+\.\d+)/);
  if (pairMatch) {
    return { lat: Number(pairMatch[1]), lng: Number(pairMatch[2]) };
  }
  return null;
}

function makeDefaultConfig(bhk: BhkOption = 3): ConfigDraft {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    bhk,
    super_area_sqft: bhk === 2 ? '1450' : bhk === 4 ? '3200' : '2150',
    carpet_area_sqft: bhk === 2 ? '980' : bhk === 4 ? '2150' : '1450',
    smallest_bedroom_sqft: bhk === 2 ? '110' : bhk === 4 ? '140' : '125',
    smallest_bedroom_dims: bhk === 2 ? '10x11 ft' : bhk === 4 ? '11.5x12 ft' : '10.5x12 ft',
    buy_min_cr: bhk === 2 ? '1.8' : bhk === 4 ? '4.8' : '3.0',
    buy_max_cr: bhk === 2 ? '2.2' : bhk === 4 ? '5.6' : '3.6',
    price_psf_median: '',
    rent_min_k: bhk === 2 ? '45' : bhk === 4 ? '115' : '72',
    rent_max_k: bhk === 2 ? '55' : bhk === 4 ? '140' : '88',
    rent_yield_pct: '',
  };
}

export function SocietyFormModal({
  isOpen,
  onClose,
  onCreated,
}: SocietyFormModalProps) {
  const [name, setName] = useState('');
  const [builder, setBuilder] = useState('');
  const [sector, setSector] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [corridor, setCorridor] = useState<Corridor>('Golf Course Extension Road');

  const [coordsPaste, setCoordsPaste] = useState('');
  const [lat, setLat] = useState(String(CORRIDOR_DEFAULTS['Golf Course Extension Road'].lat));
  const [lng, setLng] = useState(String(CORRIDOR_DEFAULTS['Golf Course Extension Road'].lng));
  const [coordsTouched, setCoordsTouched] = useState(false);

  const [possessionStatus, setPossessionStatus] =
    useState<PossessionStatus>('ready_to_move');
  const [yearBuilt, setYearBuilt] = useState('2024');
  const [totalAcres, setTotalAcres] = useState('');
  const [totalUnits, setTotalUnits] = useState('');

  const [hreraId, setHreraId] = useState('');
  const [hreraStatus, setHreraStatus] = useState<HreraStatus>('registered');
  const [ocStatus, setOcStatus] = useState<OcStatus>('received');

  const [waterloggingRisk, setWaterloggingRisk] = useState<WaterloggingRisk>('low');
  const [waterloggingNote, setWaterloggingNote] = useState('');
  const [aqiZoneNote, setAqiZoneNote] = useState('');
  const [carpetEfficiency, setCarpetEfficiency] = useState('');
  const [maintenancePsf, setMaintenancePsf] = useState('6.5');

  const [commuteCyber, setCommuteCyber] = useState('24');
  const [commuteGcr, setCommuteGcr] = useState('10');
  const [commuteMetro, setCommuteMetro] = useState('12');
  const [commuteAirport, setCommuteAirport] = useState('34');
  const [commuteNh48, setCommuteNh48] = useState('18');

  const [highlightsText, setHighlightsText] = useState('');
  const [amenitiesText, setAmenitiesText] = useState(
    'Clubhouse, Swimming Pool, Gym, 24x7 Security, Power Backup',
  );

  const [hasActiveInventory, setHasActiveInventory] = useState(true);
  const [activeUnitsCount, setActiveUnitsCount] = useState('1');
  const [moneyestateVerified, setMoneyestateVerified] = useState(true);
  const [brokerNote, setBrokerNote] = useState('');

  const [configs, setConfigs] = useState<ConfigDraft[]>([makeDefaultConfig(3)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const def = CORRIDOR_DEFAULTS['Golf Course Extension Road'];
    setName('');
    setBuilder('');
    setSector('');
    setSlug('');
    setSlugTouched(false);
    setCorridor('Golf Course Extension Road');
    setCoordsPaste('');
    setLat(String(def.lat));
    setLng(String(def.lng));
    setCoordsTouched(false);
    setPossessionStatus('ready_to_move');
    setYearBuilt('2024');
    setTotalAcres('');
    setTotalUnits('');
    setHreraId('');
    setHreraStatus('registered');
    setOcStatus('received');
    setWaterloggingRisk('low');
    setWaterloggingNote('');
    setAqiZoneNote('');
    setCarpetEfficiency('');
    setMaintenancePsf('6.5');
    setCommuteCyber(String(def.commute.cyber_city));
    setCommuteGcr(String(def.commute.golf_course_rd));
    setCommuteMetro(String(def.commute.rapid_metro));
    setCommuteAirport(String(def.commute.igi_airport));
    setCommuteNh48(String(def.commute.nh48));
    setHighlightsText('');
    setAmenitiesText('Clubhouse, Swimming Pool, Gym, 24x7 Security, Power Backup');
    setHasActiveInventory(true);
    setActiveUnitsCount('1');
    setMoneyestateVerified(true);
    setBrokerNote('');
    setConfigs([makeDefaultConfig(3)]);
    setError(null);
  }, [isOpen]);

  const handleNameOrSectorChange = (nextName: string, nextSector: string) => {
    setName(nextName);
    setSector(nextSector);
    if (!slugTouched) {
      setSlug(slugifySocietyId(nextName, nextSector));
    }
  };

  const handleCorridorChange = (nextCorridor: Corridor) => {
    setCorridor(nextCorridor);
    const def = CORRIDOR_DEFAULTS[nextCorridor];
    if (!coordsTouched) {
      setLat(String(def.lat));
      setLng(String(def.lng));
    }
    setCommuteCyber(String(def.commute.cyber_city));
    setCommuteGcr(String(def.commute.golf_course_rd));
    setCommuteMetro(String(def.commute.rapid_metro));
    setCommuteAirport(String(def.commute.igi_airport));
    setCommuteNh48(String(def.commute.nh48));
  };

  const handleExtractCoords = (value: string) => {
    setCoordsPaste(value);
    const parsed = parseCoordsInput(value);
    if (parsed) {
      setLat(parsed.lat.toFixed(5));
      setLng(parsed.lng.toFixed(5));
      setCoordsTouched(true);
    }
  };

  const updateConfig = (key: string, patch: Partial<ConfigDraft>) => {
    setConfigs((prev) => prev.map((c) => (c.key === key ? { ...c, ...patch } : c)));
  };

  const addConfigRow = () => {
    const used = new Set(configs.map((c) => c.bhk));
    const nextBhk = BHK_OPTIONS.find((b) => !used.has(b)) ?? 4;
    setConfigs((prev) => [...prev, makeDefaultConfig(nextBhk)]);
  };

  const removeConfigRow = (key: string) => {
    setConfigs((prev) => prev.filter((c) => c.key !== key));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanBuilder = builder.trim();
    const cleanSector = sector.trim();
    const cleanId = (slug.trim() || slugifySocietyId(cleanName, cleanSector)).toLowerCase();

    if (!cleanName || !cleanBuilder || !cleanSector) {
      setError('Society name, builder, and sector are required.');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanId)) {
      setError('Slug ID must contain only lowercase letters, numbers, and hyphens.');
      return;
    }

    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!Number.isFinite(latNum) || latNum < 28.3 || latNum > 28.56) {
      setError('Latitude must be within Gurugram bounds (28.30 to 28.56).');
      return;
    }
    if (!Number.isFinite(lngNum) || lngNum < 76.88 || lngNum > 77.18) {
      setError('Longitude must be within Gurugram bounds (76.88 to 77.18).');
      return;
    }

    const yearNum = yearBuilt.trim() ? Number(yearBuilt) : null;
    if (yearNum !== null && (!Number.isInteger(yearNum) || yearNum < 1995 || yearNum > 2035)) {
      setError('Year built / possession must be a whole year between 1995 and 2035.');
      return;
    }

    const acresNum = totalAcres.trim() ? Number(totalAcres) : null;
    if (acresNum !== null && (!Number.isFinite(acresNum) || acresNum <= 0)) {
      setError('Total acres must be greater than 0.');
      return;
    }

    const unitsNum = totalUnits.trim() ? Number(totalUnits) : null;
    if (unitsNum !== null && (!Number.isInteger(unitsNum) || unitsNum <= 0)) {
      setError('Total units must be a positive whole number.');
      return;
    }

    const maintNum = maintenancePsf.trim() ? Number(maintenancePsf) : null;
    if (maintNum !== null && (!Number.isFinite(maintNum) || maintNum < 0)) {
      setError('Maintenance ₹/sq ft must be 0 or greater.');
      return;
    }

    if (configs.length === 0) {
      setError('Add at least one BHK configuration so prices appear on the map.');
      return;
    }

    const seenBhks = new Set<number>();
    const parsedConfigs: NewSocietyConfigInput[] = [];

    for (const c of configs) {
      if (seenBhks.has(c.bhk)) {
        setError(`Duplicate ${c.bhk} BHK row. Each BHK type can only appear once.`);
        return;
      }
      seenBhks.add(c.bhk);

      const superArea = Math.round(Number(c.super_area_sqft));
      const carpetArea = Math.round(Number(c.carpet_area_sqft));
      const smallBed = Math.round(Number(c.smallest_bedroom_sqft));
      const buyMin = Number(c.buy_min_cr);
      const buyMax = Number(c.buy_max_cr);
      const rentMin = Math.round(Number(c.rent_min_k));
      const rentMax = Math.round(Number(c.rent_max_k));

      if (!Number.isFinite(superArea) || superArea <= 0) {
        setError(`${c.bhk} BHK: Super area must be greater than 0.`);
        return;
      }
      if (!Number.isFinite(carpetArea) || carpetArea <= 0 || carpetArea > superArea) {
        setError(`${c.bhk} BHK: Carpet area must be > 0 and ≤ super area.`);
        return;
      }
      if (!Number.isFinite(smallBed) || smallBed <= 0) {
        setError(`${c.bhk} BHK: Smallest bedroom area must be > 0.`);
        return;
      }
      if (!Number.isFinite(buyMin) || buyMin <= 0 || !Number.isFinite(buyMax) || buyMax < buyMin) {
        setError(`${c.bhk} BHK: Buy Max (Cr) must be ≥ Buy Min (Cr) and > 0.`);
        return;
      }
      if (!Number.isFinite(rentMin) || rentMin <= 0 || !Number.isFinite(rentMax) || rentMax < rentMin) {
        setError(`${c.bhk} BHK: Rent Max (K/mo) must be ≥ Rent Min (K/mo) and > 0.`);
        return;
      }

      const midBuyCr = (buyMin + buyMax) / 2;
      const midRentK = (rentMin + rentMax) / 2;
      const autoPsf = Math.max(1000, Math.round((midBuyCr * 10_000_000) / superArea));
      const psf = c.price_psf_median.trim() ? Math.round(Number(c.price_psf_median)) : autoPsf;

      const autoYield = Number(
        Math.min(15, Math.max(0, ((midRentK * 12_000) / (midBuyCr * 10_000_000)) * 100)).toFixed(2),
      );
      const rentYield = c.rent_yield_pct.trim() ? Number(c.rent_yield_pct) : autoYield;

      if (!Number.isFinite(psf) || psf <= 0) {
        setError(`${c.bhk} BHK: Median ₹/sq ft must be > 0.`);
        return;
      }
      if (!Number.isFinite(rentYield) || rentYield < 0 || rentYield > 15) {
        setError(`${c.bhk} BHK: Rent yield % must be between 0 and 15.`);
        return;
      }

      parsedConfigs.push({
        bhk: c.bhk,
        super_area_sqft: superArea,
        carpet_area_sqft: carpetArea,
        smallest_bedroom_sqft: smallBed,
        smallest_bedroom_dims: c.smallest_bedroom_dims.trim() || '11x11 ft',
        buy_min_cr: Number(buyMin.toFixed(2)),
        buy_max_cr: Number(buyMax.toFixed(2)),
        price_psf_median: psf,
        rent_min_k: rentMin,
        rent_max_k: rentMax,
        rent_yield_pct: Number(rentYield.toFixed(2)),
      });
    }

    const firstCfg = parsedConfigs[0];
    const autoEfficiency = firstCfg
      ? Number(
          Math.min(90, Math.max(40, (firstCfg.carpet_area_sqft / firstCfg.super_area_sqft) * 100)).toFixed(1),
        )
      : null;
    const effNum = carpetEfficiency.trim() ? Number(carpetEfficiency) : autoEfficiency;
    if (effNum !== null && (!Number.isFinite(effNum) || effNum < 40 || effNum > 90)) {
      setError('Carpet efficiency % must be between 40 and 90.');
      return;
    }

    const commute_mins = {
      cyber_city: Math.max(1, Math.round(Number(commuteCyber) || 20)),
      golf_course_rd: Math.max(1, Math.round(Number(commuteGcr) || 15)),
      rapid_metro: Math.max(1, Math.round(Number(commuteMetro) || 15)),
      igi_airport: Math.max(1, Math.round(Number(commuteAirport) || 30)),
      nh48: Math.max(1, Math.round(Number(commuteNh48) || 15)),
    };

    const splitCsv = (raw: string) =>
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const payload: NewSocietyInput = {
      id: cleanId,
      name: cleanName,
      builder: cleanBuilder,
      sector: cleanSector,
      corridor,
      lat: Number(latNum.toFixed(6)),
      lng: Number(lngNum.toFixed(6)),
      possession_status: possessionStatus,
      year_built: yearNum,
      total_acres: acresNum,
      total_units: unitsNum,
      hrera_id: hreraId.trim() || null,
      hrera_status: hreraStatus,
      oc_status: ocStatus,
      waterlogging_risk: waterloggingRisk,
      waterlogging_note: waterloggingNote.trim(),
      aqi_zone_note: aqiZoneNote.trim(),
      carpet_efficiency_pct: effNum,
      maintenance_psf: maintNum,
      commute_mins,
      highlights: splitCsv(highlightsText),
      amenities: splitCsv(amenitiesText),
      moneyestate_verified: moneyestateVerified,
      has_active_inventory: hasActiveInventory,
      active_units_count: hasActiveInventory
        ? Math.max(1, Math.round(Number(activeUnitsCount) || 1))
        : 0,
      broker_note: brokerNote.trim(),
    };

    setSaving(true);
    try {
      const created = await createSocietyAdmin(payload, parsedConfigs);
      onCreated(created);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save society. Check Supabase migration and permissions.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <FluidSheetModal
      open={isOpen}
      onClose={onClose}
      disableDismiss={saving}
      title="Add New Society"
      subtitle="Publishes directly to the /explore map and society list"
      maxWidthClass="sm:max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6 p-5 sm:p-6">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {/* 1. Basic Identity */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
            1. Society Identity
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="soc-name" className="mb-1 block text-xs font-medium text-muted">
                Society Name *
              </label>
              <input
                id="soc-name"
                type="text"
                required
                placeholder="e.g. DLF The Arbour"
                value={name}
                onChange={(e) => handleNameOrSectorChange(e.target.value, sector)}
                className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="soc-builder" className="mb-1 block text-xs font-medium text-muted">
                Builder *
              </label>
              <input
                id="soc-builder"
                type="text"
                required
                placeholder="e.g. DLF"
                value={builder}
                onChange={(e) => setBuilder(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="soc-sector" className="mb-1 block text-xs font-medium text-muted">
                Sector *
              </label>
              <input
                id="soc-sector"
                type="text"
                required
                placeholder="e.g. Sector 63"
                value={sector}
                onChange={(e) => handleNameOrSectorChange(name, e.target.value)}
                className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="soc-corridor" className="mb-1 block text-xs font-medium text-muted">
                Corridor *
              </label>
              <select
                id="soc-corridor"
                value={corridor}
                onChange={(e) => handleCorridorChange(e.target.value as Corridor)}
                className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink"
              >
                {CORRIDORS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="soc-slug" className="mb-1 block text-xs font-medium text-muted">
                URL Slug ID * (auto-generated)
              </label>
              <input
                id="soc-slug"
                type="text"
                required
                placeholder="dlf-the-arbour-sector-63"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                }}
                className="apple-input min-h-[44px] w-full px-3.5 font-mono text-sm text-ink"
              />
            </div>
          </div>
        </section>

        {/* 2. Map Pin Location */}
        <section className="space-y-3 rounded-2xl border border-line bg-subtle p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
              <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              2. Map Pin Location (Gurugram)
            </h3>
            <button
              type="button"
              onClick={() => {
                const def = CORRIDOR_DEFAULTS[corridor];
                setLat(String(def.lat));
                setLng(String(def.lng));
                setCoordsTouched(false);
              }}
              className="text-xs font-semibold text-accent hover:underline"
            >
              Reset to {corridor} center
            </button>
          </div>

          <div>
            <label htmlFor="soc-coords-paste" className="mb-1 block text-xs font-medium text-muted">
              Quick Paste: Google Maps link or &quot;lat, lng&quot;
            </label>
            <input
              id="soc-coords-paste"
              type="text"
              placeholder="Paste Google Maps URL or 28.4092, 77.0815"
              value={coordsPaste}
              onChange={(e) => handleExtractCoords(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="soc-lat" className="mb-1 block text-xs font-medium text-muted">
                Latitude * (28.30–28.56)
              </label>
              <input
                id="soc-lat"
                type="number"
                step="any"
                required
                value={lat}
                onChange={(e) => {
                  setCoordsTouched(true);
                  setLat(e.target.value);
                }}
                className="apple-input min-h-[44px] w-full px-3.5 text-sm tabular-nums text-ink"
              />
            </div>
            <div>
              <label htmlFor="soc-lng" className="mb-1 block text-xs font-medium text-muted">
                Longitude * (76.88–77.18)
              </label>
              <input
                id="soc-lng"
                type="number"
                step="any"
                required
                value={lng}
                onChange={(e) => {
                  setCoordsTouched(true);
                  setLng(e.target.value);
                }}
                className="apple-input min-h-[44px] w-full px-3.5 text-sm tabular-nums text-ink"
              />
            </div>
          </div>
        </section>

        {/* 3. BHK Configurations */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
              3. BHK Configurations & Pricing *
            </h3>
            {configs.length < BHK_OPTIONS.length && (
              <button
                type="button"
                onClick={addConfigRow}
                className="apple-press inline-flex items-center gap-1 rounded-lg border border-softline bg-soft px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add BHK</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {configs.map((cfg, idx) => (
              <div
                key={cfg.key}
                className="space-y-3 rounded-2xl border border-line bg-subtle p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    Configuration #{idx + 1}
                  </span>
                  {configs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeConfigRow(cfg.key)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      BHK *
                    </label>
                    <select
                      value={cfg.bhk}
                      onChange={(e) =>
                        updateConfig(cfg.key, { bhk: Number(e.target.value) as BhkOption })
                      }
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm text-ink"
                    >
                      {BHK_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b} BHK
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Super Area (sqft) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={cfg.super_area_sqft}
                      onChange={(e) =>
                        updateConfig(cfg.key, { super_area_sqft: e.target.value })
                      }
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Carpet Area (sqft) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={cfg.carpet_area_sqft}
                      onChange={(e) =>
                        updateConfig(cfg.key, { carpet_area_sqft: e.target.value })
                      }
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Smallest Bed (sqft) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={cfg.smallest_bedroom_sqft}
                      onChange={(e) =>
                        updateConfig(cfg.key, { smallest_bedroom_sqft: e.target.value })
                      }
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Buy Min (₹ Cr) *
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min={0.1}
                      required
                      value={cfg.buy_min_cr}
                      onChange={(e) => updateConfig(cfg.key, { buy_min_cr: e.target.value })}
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Buy Max (₹ Cr) *
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min={0.1}
                      required
                      value={cfg.buy_max_cr}
                      onChange={(e) => updateConfig(cfg.key, { buy_max_cr: e.target.value })}
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Rent Min (₹K/mo) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={cfg.rent_min_k}
                      onChange={(e) => updateConfig(cfg.key, { rent_min_k: e.target.value })}
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Rent Max (₹K/mo) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={cfg.rent_max_k}
                      onChange={(e) => updateConfig(cfg.key, { rent_max_k: e.target.value })}
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
                    />
                  </div>

                  <div className="col-span-2">
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Smallest Bed Dims (e.g. 10.5x12 ft)
                    </label>
                    <input
                      type="text"
                      value={cfg.smallest_bedroom_dims}
                      onChange={(e) =>
                        updateConfig(cfg.key, { smallest_bedroom_dims: e.target.value })
                      }
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Median ₹/sqft (auto)
                    </label>
                    <input
                      type="number"
                      placeholder="Auto"
                      value={cfg.price_psf_median}
                      onChange={(e) =>
                        updateConfig(cfg.key, { price_psf_median: e.target.value })
                      }
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Rent Yield % (auto)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Auto"
                      value={cfg.rent_yield_pct}
                      onChange={(e) =>
                        updateConfig(cfg.key, { rent_yield_pct: e.target.value })
                      }
                      className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Possession, Regulatory & Reality Checks */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
            4. Possession, HRERA & Ground Reality
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Possession</label>
              <select
                value={possessionStatus}
                onChange={(e) => setPossessionStatus(e.target.value as PossessionStatus)}
                className="apple-input min-h-[44px] w-full px-3 text-sm text-ink"
              >
                <option value="ready_to_move">Ready to Move</option>
                <option value="under_construction">Under Construction</option>
                <option value="new_launch">New Launch</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Year Built / Possession
              </label>
              <input
                type="number"
                min={1995}
                max={2035}
                value={yearBuilt}
                onChange={(e) => setYearBuilt(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3 text-sm tabular-nums text-ink"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Waterlogging Risk
              </label>
              <select
                value={waterloggingRisk}
                onChange={(e) => setWaterloggingRisk(e.target.value as WaterloggingRisk)}
                className="apple-input min-h-[44px] w-full px-3 text-sm text-ink"
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted">HRERA Status</label>
              <select
                value={hreraStatus}
                onChange={(e) => setHreraStatus(e.target.value as HreraStatus)}
                className="apple-input min-h-[44px] w-full px-3 text-sm text-ink"
              >
                <option value="registered">Registered</option>
                <option value="completed">Completed</option>
                <option value="exempt_pre_rera">Exempt (Pre-RERA)</option>
                <option value="expired_renewed">Expired / Renewed</option>
                <option value="pending">Pending</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted">OC Status</label>
              <select
                value={ocStatus}
                onChange={(e) => setOcStatus(e.target.value as OcStatus)}
                className="apple-input min-h-[44px] w-full px-3 text-sm text-ink"
              >
                <option value="received">Received (0% GST if Ready)</option>
                <option value="partial">Partial</option>
                <option value="applied">Applied</option>
                <option value="pending">Pending</option>
                <option value="not_applicable">Not Applicable</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                HRERA ID (optional)
              </label>
              <input
                type="text"
                placeholder="RC/REP/HARERA/GGM/..."
                value={hreraId}
                onChange={(e) => setHreraId(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3 text-sm text-ink"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Total Acres (optional)
              </label>
              <input
                type="number"
                step="0.1"
                min={0.1}
                placeholder="e.g. 12.5"
                value={totalAcres}
                onChange={(e) => setTotalAcres(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3 text-sm tabular-nums text-ink"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Total Units (optional)
              </label>
              <input
                type="number"
                min={1}
                placeholder="e.g. 650"
                value={totalUnits}
                onChange={(e) => setTotalUnits(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3 text-sm tabular-nums text-ink"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Maintenance (₹/sqft)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                value={maintenancePsf}
                onChange={(e) => setMaintenancePsf(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3 text-sm tabular-nums text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">
                Cyber City (min)
              </label>
              <input
                type="number"
                min={1}
                value={commuteCyber}
                onChange={(e) => setCommuteCyber(e.target.value)}
                className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">
                GCR (min)
              </label>
              <input
                type="number"
                min={1}
                value={commuteGcr}
                onChange={(e) => setCommuteGcr(e.target.value)}
                className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">
                Metro (min)
              </label>
              <input
                type="number"
                min={1}
                value={commuteMetro}
                onChange={(e) => setCommuteMetro(e.target.value)}
                className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">
                Airport (min)
              </label>
              <input
                type="number"
                min={1}
                value={commuteAirport}
                onChange={(e) => setCommuteAirport(e.target.value)}
                className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">
                NH-48 (min)
              </label>
              <input
                type="number"
                min={1}
                value={commuteNh48}
                onChange={(e) => setCommuteNh48(e.target.value)}
                className="apple-input min-h-[40px] w-full px-2.5 text-sm tabular-nums text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Carpet Efficiency % (auto)
              </label>
              <input
                type="number"
                step="0.5"
                min={40}
                max={90}
                placeholder="Auto from BHK #1"
                value={carpetEfficiency}
                onChange={(e) => setCarpetEfficiency(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3 text-sm tabular-nums text-ink"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-muted">
                Waterlogging Note
              </label>
              <input
                type="text"
                placeholder="e.g. Elevated internal roads; main sector road clears fast."
                value={waterloggingNote}
                onChange={(e) => setWaterloggingNote(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3 text-sm text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                AQI / Environment Note
              </label>
              <input
                type="text"
                placeholder="e.g. Green belt facing; quieter than main highway."
                value={aqiZoneNote}
                onChange={(e) => setAqiZoneNote(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3 text-sm text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Highlights (comma-separated)
              </label>
              <input
                type="text"
                placeholder="Low density, Corner park views, Modern clubhouse"
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                className="apple-input min-h-[44px] w-full px-3 text-sm text-ink"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              Amenities (comma-separated)
            </label>
            <input
              type="text"
              value={amenitiesText}
              onChange={(e) => setAmenitiesText(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3 text-sm text-ink"
            />
          </div>
        </section>

        {/* 5. MoneyEstate Desk Flags */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
            5. MoneyEstate Desk Status
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-line bg-subtle px-3.5 py-2 text-sm font-medium text-ink">
              <span>Active Inventory</span>
              <input
                type="checkbox"
                checked={hasActiveInventory}
                onChange={(e) => setHasActiveInventory(e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
            </label>

            <div className="flex items-center gap-2 rounded-xl border border-line bg-subtle px-3.5 py-1.5">
              <label htmlFor="soc-active-units" className="text-sm font-medium text-muted">
                Units
              </label>
              <input
                id="soc-active-units"
                type="number"
                min={0}
                max={999}
                disabled={!hasActiveInventory}
                value={activeUnitsCount}
                onChange={(e) => setActiveUnitsCount(e.target.value)}
                className="apple-input min-h-[38px] w-full px-2.5 text-sm font-semibold tabular-nums text-ink disabled:opacity-50"
              />
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-line bg-subtle px-3.5 py-2 text-sm font-medium text-ink">
              <span>Desk Verified</span>
              <input
                type="checkbox"
                checked={moneyestateVerified}
                onChange={(e) => setMoneyestateVerified(e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
            </label>
          </div>

          <div>
            <label htmlFor="soc-broker-note" className="mb-1 block text-xs font-medium text-muted">
              MoneyEstate Desk Take (shown on Reality Card)
            </label>
            <textarea
              id="soc-broker-note"
              rows={2}
              placeholder="Share honest desk advice: best stacks, resale liquidity, or watch-outs."
              value={brokerNote}
              onChange={(e) => setBrokerNote(e.target.value)}
              className="apple-input w-full px-3.5 py-2 text-sm text-ink"
            />
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="apple-press inline-flex min-h-[44px] items-center rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-ink disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{saving ? 'Adding Society…' : 'Add Society to Map'}</span>
          </button>
        </div>
      </form>
    </FluidSheetModal>
  );
}
