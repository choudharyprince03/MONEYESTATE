import { describe, expect, it } from 'vitest';
import seedData from '../../../data/gurgaonSocieties.json';
import type { Property } from '../../../types/database';
import {
  CORRIDORS,
  type GurgaonSeedDataset,
  type SocietyWithConfigs,
} from '../../../types/explorer';
import {
  calculateAllInCost,
  getBedroomVerdict,
  getCarpetEfficiencyPct,
} from '../costMath';
import { loadFallbackSocieties } from '../fallbackSeed';
import {
  DEFAULT_FILTERS,
  filterAndSortSocieties,
  getMatchingConfigs,
  matchLiveProperties,
  parseExplorerUrl,
  serializeExplorerUrl,
} from '../filterEngine';
import {
  buildCompareWhatsAppText,
  buildShareableBoardUrl,
  buildShortlistWhatsAppText,
  buildSocietyWhatsAppText,
} from '../whatsappBuilder';

const dataset = seedData as unknown as GurgaonSeedDataset;

const hydratedSocieties: SocietyWithConfigs[] = dataset.societies.map((soc) => ({
  ...soc,
  configs: soc.configs.map((cfg) => ({ ...cfg, society_id: soc.id })),
}));

describe('gurgaonSocieties seed integrity', () => {
  it('contains 42 real societies evenly distributed across all 6 corridors with valid coordinates', () => {
    expect(dataset.societies).toHaveLength(42);
    expect(dataset.meta.total_societies).toBe(42);

    const corridorCounts = new Map<string, number>();
    let activeCount = 0;
    let verifiedCount = 0;

    for (const soc of dataset.societies) {
      expect(soc.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(soc.lat).toBeGreaterThanOrEqual(28.35);
      expect(soc.lat).toBeLessThanOrEqual(28.53);
      expect(soc.lng).toBeGreaterThanOrEqual(76.92);
      expect(soc.lng).toBeLessThanOrEqual(77.13);
      expect(soc.hrera_id).toBeNull();
      expect(soc.configs.length).toBeGreaterThan(0);

      corridorCounts.set(soc.corridor, (corridorCounts.get(soc.corridor) ?? 0) + 1);
      if (soc.has_active_inventory && soc.active_units_count > 0) activeCount += 1;
      if (soc.moneyestate_verified) verifiedCount += 1;

      for (const cfg of soc.configs) {
        expect(cfg.carpet_area_sqft).toBeLessThanOrEqual(cfg.super_area_sqft);
        expect(cfg.buy_max_cr).toBeGreaterThanOrEqual(cfg.buy_min_cr);
        expect(cfg.rent_max_k).toBeGreaterThanOrEqual(cfg.rent_min_k);
        expect(cfg.smallest_bedroom_sqft).toBeGreaterThan(0);
      }
    }

    for (const corridor of CORRIDORS) {
      expect(corridorCounts.get(corridor)).toBe(7);
    }
    expect(activeCount).toBe(12);
    expect(verifiedCount).toBe(20);
  });

  it('loads fallback societies dynamically with society_id hydrated on configs', async () => {
    const loaded = await loadFallbackSocieties();
    expect(loaded).toHaveLength(42);
    expect(loaded[0].configs[0].society_id).toBe(loaded[0].id);
  });
});

describe('costMath', () => {
  it('computes Haryana MCG stamp duty, OC-gated 0% GST, EMI, and net rent yield', () => {
    const readyOc = calculateAllInCost({
      ticketPriceCr: 3.0,
      superAreaSqft: 2000,
      maintenancePsf: 6,
      possessionStatus: 'ready_to_move',
      ocStatus: 'received',
      buyerType: 'female',
      downPaymentPct: 20,
      interestRatePct: 8.5,
      tenureYears: 20,
      monthlyRentK: 85,
    });

    expect(readyOc.ticketPriceInr).toBe(30_000_000);
    expect(readyOc.stampDutyPct).toBe(0.05);
    expect(readyOc.stampDutyInr).toBe(1_500_000);
    expect(readyOc.registrationInr).toBe(50_000);
    expect(readyOc.estGstPct).toBe(0);
    expect(readyOc.estGstInr).toBe(0);
    expect(readyOc.ocWarning).toBe(false);
    expect(readyOc.totalAllInCostInr).toBe(31_550_000);
    expect(readyOc.monthlyMaintenanceInr).toBe(12_000);
    expect(readyOc.grossRentYieldPct).toBe(3.4);
    expect(readyOc.netRentYieldPct).toBe(2.92);
    expect(readyOc.monthlyEmiInr).toBeGreaterThan(200_000);
  });

  it('applies 5% GST and flags OC warning when ready society lacks full OC', () => {
    const partialOc = calculateAllInCost({
      ticketPriceCr: 2.0,
      superAreaSqft: 1400,
      maintenancePsf: 5,
      possessionStatus: 'ready_to_move',
      ocStatus: 'partial',
      buyerType: 'male',
      downPaymentPct: 20,
      interestRatePct: 8.5,
      tenureYears: 20,
      monthlyRentK: 55,
    });

    expect(partialOc.stampDutyPct).toBe(0.07);
    expect(partialOc.estGstPct).toBe(0.05);
    expect(partialOc.estGstInr).toBe(1_000_000);
    expect(partialOc.ocWarning).toBe(true);
  });

  it('classifies smallest bedroom sizes and computes per-config carpet efficiency', () => {
    expect(getBedroomVerdict(132).tier).toBe('full_family');
    expect(getBedroomVerdict(110).tier).toBe('standard');
    expect(getBedroomVerdict(95).tier).toBe('compact');

    const pct = getCarpetEfficiencyPct(
      { super_area_sqft: 2000, carpet_area_sqft: 1360 },
      { carpet_efficiency_pct: 65 },
    );
    expect(pct).toBe(68);
  });
});

describe('filterEngine', () => {
  it('enforces same-row config matching so 2BHK budget cannot pair with 4BHK bedroom size', () => {
    const synthetic: SocietyWithConfigs = {
      ...hydratedSocieties[0],
      id: 'synthetic-test-society',
      configs: [
        {
          society_id: 'synthetic-test-society',
          bhk: 2,
          super_area_sqft: 1200,
          carpet_area_sqft: 800,
          smallest_bedroom_sqft: 95,
          smallest_bedroom_dims: '9.5x10 ft',
          buy_min_cr: 1.5,
          buy_max_cr: 1.8,
          price_psf_median: 13750,
          rent_min_k: 42,
          rent_max_k: 50,
          rent_yield_pct: 3.3,
        },
        {
          society_id: 'synthetic-test-society',
          bhk: 4,
          super_area_sqft: 2800,
          carpet_area_sqft: 1900,
          smallest_bedroom_sqft: 144,
          smallest_bedroom_dims: '12x12 ft',
          buy_min_cr: 4.5,
          buy_max_cr: 5.2,
          price_psf_median: 17300,
          rent_min_k: 110,
          rent_max_k: 130,
          rent_yield_pct: 2.9,
        },
      ],
    };

    const matches = getMatchingConfigs(synthetic, {
      ...DEFAULT_FILTERS,
      budgetMax: 2.0,
      smallestBedroomMinSqft: 120,
    });
    expect(matches).toHaveLength(0);

    const results = filterAndSortSocieties([synthetic], {
      ...DEFAULT_FILTERS,
      budgetMax: 2.0,
      smallestBedroomMinSqft: 120,
    });
    expect(results).toHaveLength(0);
  });

  it('supports all 6 presets accurately', () => {
    const cyber20 = filterAndSortSocieties(hydratedSocieties, {
      ...DEFAULT_FILTERS,
      preset: 'cyber_city_20',
      sort: 'commute_cyber_city_asc',
    });
    expect(cyber20.length).toBeGreaterThan(5);
    expect(cyber20.every((s) => s.commute_mins.cyber_city <= 20)).toBe(true);

    const family3bhk = filterAndSortSocieties(hydratedSocieties, {
      ...DEFAULT_FILTERS,
      preset: 'family_3bhk_real',
    });
    expect(family3bhk.length).toBeGreaterThan(10);

    const lowWl = filterAndSortSocieties(hydratedSocieties, {
      ...DEFAULT_FILTERS,
      preset: 'low_waterlogging',
    });
    expect(lowWl.every((s) => s.waterlogging_risk === 'low')).toBe(true);

    const dwarka = filterAndSortSocieties(hydratedSocieties, {
      ...DEFAULT_FILTERS,
      preset: 'dwarka_exp_growth',
    });
    expect(dwarka).toHaveLength(7);

    const highYield = filterAndSortSocieties(hydratedSocieties, {
      ...DEFAULT_FILTERS,
      preset: 'high_rent_yield',
    });
    expect(highYield.length).toBeGreaterThan(4);

    const active = filterAndSortSocieties(hydratedSocieties, {
      ...DEFAULT_FILTERS,
      preset: 'active_inventory',
    });
    expect(active).toHaveLength(12);
  });

  it('round-trips ExplorerUrlState cleanly through serialize and parse', () => {
    const params = serializeExplorerUrl(
      {
        ...DEFAULT_FILTERS,
        mode: 'rent',
        preset: 'high_rent_yield',
        corridors: ['Sohna Road', 'SPR'],
        bhk: [3, 3.5],
        budgetMin: 50,
        budgetMax: 120,
        smallestBedroomMinSqft: 120,
        waterlogging: 'low_moderate',
        possession: ['ready_to_move'],
        verifiedOnly: true,
        activeInventoryOnly: true,
        sort: 'psf_asc',
        query: 'Nirvana',
      },
      ['unitech-fresco-nirvana-sector-50', 'tata-primanti-sector-72'],
      ['unitech-fresco-nirvana-sector-50', 'tata-primanti-sector-72'],
      'unitech-fresco-nirvana-sector-50',
    );

    const parsed = parseExplorerUrl(params);
    expect(parsed.filters.mode).toBe('rent');
    expect(parsed.filters.preset).toBe('high_rent_yield');
    expect(parsed.filters.corridors).toEqual(['Sohna Road', 'SPR']);
    expect(parsed.filters.bhk).toEqual([3, 3.5]);
    expect(parsed.filters.budgetMin).toBe(50);
    expect(parsed.filters.budgetMax).toBe(120);
    expect(parsed.filters.smallestBedroomMinSqft).toBe(120);
    expect(parsed.filters.waterlogging).toBe('low_moderate');
    expect(parsed.filters.verifiedOnly).toBe(true);
    expect(parsed.filters.activeInventoryOnly).toBe(true);
    expect(parsed.filters.sort).toBe('psf_asc');
    expect(parsed.shortlistIds).toHaveLength(2);
    expect(parsed.compareIds).toHaveLength(2);
    expect(parsed.focusId).toBe('unitech-fresco-nirvana-sector-50');
  });

  it('cross-links published MoneyEstate properties by sector or society name', () => {
    const targetSociety = hydratedSocieties.find(
      (s) => s.id === 'dlf-crest-sector-54',
    )!;
    const sampleProps: Property[] = [
      {
        id: '1',
        slug: 'crest-3bhk-54',
        title: 'DLF Crest 3 BHK Park Facing',
        status: 'PUBLISHED',
        transaction_type: 'BUY',
        property_type: 'RESIDENTIAL',
        price_amount: 95_000_000,
        sector: 'Sector 54',
        location: 'Golf Course Road',
        bedrooms: 3,
        bathrooms: 4,
        area_size: 2246,
        area_unit: 'sq.ft',
        possession_status: 'Ready to Move',
        rera_id: null,
        description: 'Ready luxury residence',
        amenities: [],
        images: [],
        video_url: null,
        featured: true,
        is_sample: false,
        created_at: '',
        updated_at: '',
      },
      {
        id: '2',
        slug: 'draft-54',
        title: 'Draft Flat Sector 54',
        status: 'DRAFT',
        transaction_type: 'BUY',
        property_type: 'RESIDENTIAL',
        price_amount: 45_000_000,
        sector: 'Sector 54',
        location: 'Golf Course Road',
        bedrooms: 3,
        bathrooms: 3,
        area_size: 1900,
        area_unit: 'sq.ft',
        possession_status: 'Ready to Move',
        rera_id: null,
        description: 'Draft listing',
        amenities: [],
        images: [],
        video_url: null,
        featured: false,
        is_sample: false,
        created_at: '',
        updated_at: '',
      },
    ];

    const matched = matchLiveProperties(targetSociety, sampleProps);
    expect(matched).toHaveLength(1);
    expect(matched[0].slug).toBe('crest-3bhk-54');
  });
});

describe('whatsappBuilder', () => {
  it('builds society, shortlist (with >5 truncation), compare, and shareable board messages', () => {
    const url = buildShareableBoardUrl({
      filters: DEFAULT_FILTERS,
      shortlistIds: ['dlf-crest-sector-54'],
    });
    expect(url).toContain('/explore?sl=dlf-crest-sector-54');

    const singleMsg = buildSocietyWhatsAppText(
      hydratedSocieties[0],
      hydratedSocieties[0].configs[0],
      DEFAULT_FILTERS,
      url,
    );
    expect(singleMsg).toContain('DLF The Camellias');

    const bigShortlist = hydratedSocieties.slice(0, 8);
    const shortlistMsg = buildShortlistWhatsAppText(
      bigShortlist,
      DEFAULT_FILTERS,
      url,
    );
    expect(shortlistMsg).toContain('Shortlist (8)');
    expect(shortlistMsg).toContain('+ 3 more in Family Board Link');

    const compareMsg = buildCompareWhatsAppText(
      hydratedSocieties.slice(0, 2),
      DEFAULT_FILTERS,
      url,
    );
    expect(compareMsg).toContain('combined site visit for (2)');
  });
});
