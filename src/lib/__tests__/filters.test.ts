import { describe, expect, it } from 'vitest';
import type { Property } from '../../types/database';
import {
  DEFAULT_FILTERS,
  filterAndSortProperties,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
} from '../filters';

const SAMPLE_PROPERTIES: Property[] = [
  {
    id: '1',
    slug: 'dlf-almeda-sector-73',
    title: 'DLF Almeda Independent Floor',
    description: 'Spacious luxury floor in Sector 73 Gurugram.',
    transaction_type: 'BUY',
    property_type: 'BUILDER_FLOOR',
    status: 'PUBLISHED',
    price_amount: 35_000_000,
    area_size: 300,
    area_unit: 'sq.yd',
    bedrooms: 4,
    bathrooms: 4,
    possession_status: 'Ready to Move',
    sector: 'Sector 73',
    location: 'Southern Peripheral Road',
    rera_id: 'RC/REP/HARERA/GGM/101',
    images: ['/photos/dlf-almeda-1.jpg'],
    amenities: ['Lift', 'Power Backup'],
    video_url: null,
    featured: true,
    is_sample: false,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',
  },
  {
    id: '2',
    slug: 'golf-course-road-3bhk-rent',
    title: 'Golf Course Road 3 BHK Apartment',
    description: 'Fully furnished apartment for corporate lease.',
    transaction_type: 'RENT',
    property_type: 'RESIDENTIAL',
    status: 'PUBLISHED',
    price_amount: 135_000,
    area_size: 2100,
    area_unit: 'sq.ft',
    bedrooms: 3,
    bathrooms: 3,
    possession_status: 'Ready to Move',
    sector: 'Sector 42',
    location: 'Golf Course Road',
    rera_id: null,
    images: ['/photos/sample-2.svg'],
    amenities: ['Clubhouse'],
    video_url: null,
    featured: true,
    is_sample: true,
    created_at: '2026-12-05T10:00:00Z',
    updated_at: '2026-12-05T10:00:00Z',
  },
  {
    id: '3',
    slug: 'sector-39-plot',
    title: 'Sector 39 Corner Plot',
    description: 'Prime residential plot near Medanta.',
    transaction_type: 'BUY',
    property_type: 'PLOT',
    status: 'PUBLISHED',
    price_amount: 75_000_000,
    area_size: 400,
    area_unit: 'sq.yd',
    bedrooms: 0,
    bathrooms: 0,
    possession_status: 'Ready to Move',
    sector: 'Sector 39',
    location: 'HUDA Sector 39',
    rera_id: null,
    images: ['/photos/sample-5.svg'],
    amenities: [],
    video_url: null,
    featured: false,
    is_sample: true,
    created_at: '2026-12-03T10:00:00Z',
    updated_at: '2026-12-03T10:00:00Z',
  },
];

describe('filterAndSortProperties', () => {
  it('sorts newest first by default', () => {
    const result = filterAndSortProperties(SAMPLE_PROPERTIES, DEFAULT_FILTERS);
    expect(result.map((p) => p.id)).toEqual(['2', '3', '1']);
  });

  it('filters by transactionType, sector, maxBudget, and bedrooms', () => {
    const result = filterAndSortProperties(SAMPLE_PROPERTIES, {
      transactionType: 'BUY',
      sector: 'Sector 73',
      maxBudget: 40_000_000,
      bedrooms: 4,
      sort: 'newest',
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('1');
  });

  it('sorts by price_asc and price_desc', () => {
    const asc = filterAndSortProperties(SAMPLE_PROPERTIES, {
      ...DEFAULT_FILTERS,
      sort: 'price_asc',
    });
    expect(asc.map((p) => p.id)).toEqual(['2', '1', '3']);

    const desc = filterAndSortProperties(SAMPLE_PROPERTIES, {
      ...DEFAULT_FILTERS,
      sort: 'price_desc',
    });
    expect(desc.map((p) => p.id)).toEqual(['3', '1', '2']);
  });
});

describe('URL search params serialization', () => {
  it('round-trips filters cleanly and omits defaults', () => {
    const state = {
      transactionType: 'BUY' as const,
      sector: 'Sector 39',
      maxBudget: 50_000_000,
      bedrooms: 3,
      sort: 'price_asc' as const,
    };
    const params = serializeFiltersToSearchParams(state);
    expect(params.toString()).toBe(
      'type=BUY&sector=Sector+39&maxBudget=50000000&bedrooms=3&sort=price_asc',
    );
    expect(parseFiltersFromSearchParams(params)).toEqual(state);
  });

  it('returns defaults for empty or invalid search params', () => {
    const params = new URLSearchParams('type=INVALID&maxBudget=-5&sort=unknown');
    expect(parseFiltersFromSearchParams(params)).toEqual(DEFAULT_FILTERS);
  });
});
