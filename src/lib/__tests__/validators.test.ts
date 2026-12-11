import { describe, expect, it } from 'vitest';
import {
  adminLoginSchema,
  leadFormSchema,
  normalizePhone,
  propertyFormSchema,
  sellPropertyFormSchema,
} from '../validators';

describe('normalizePhone', () => {
  it('strips formatting characters', () => {
    expect(normalizePhone('+91 98110-12345')).toBe('919811012345');
  });
});

describe('leadFormSchema', () => {
  it('accepts valid lead input and normalizes phone', () => {
    const parsed = leadFormSchema.parse({
      name: 'Rohit Sharma',
      phone: '+91 98110 12345',
      message: 'Looking for 3 BHK in Sector 39',
      honeypot: '',
    });
    expect(parsed.phone).toBe('919811012345');
    expect(parsed.message).toBe('Looking for 3 BHK in Sector 39');
  });

  it('rejects non-empty honeypot and short phone numbers', () => {
    const res = leadFormSchema.safeParse({
      name: 'Bot',
      phone: '12345',
      honeypot: 'spam',
    });
    expect(res.success).toBe(false);
  });
});

describe('sellPropertyFormSchema', () => {
  it('validates seller property submission', () => {
    const res = sellPropertyFormSchema.safeParse({
      name: 'Anita Verma',
      phone: '9811098765',
      sector: 'DLF Phase 4',
      propertyType: 'BUILDER_FLOOR',
      areaSize: '300',
      areaUnit: 'sq.yd',
      expectedPriceInr: 45_000_000,
      honeypot: '',
    });
    expect(res.success).toBe(true);
  });
});

describe('adminLoginSchema', () => {
  it('requires valid email and 6+ char password', () => {
    expect(
      adminLoginSchema.safeParse({
        email: 'vikas@moneyestate.in',
        password: 'secret123',
      }).success,
    ).toBe(true);

    expect(
      adminLoginSchema.safeParse({
        email: 'not-an-email',
        password: '123',
      }).success,
    ).toBe(false);
  });
});

describe('propertyFormSchema', () => {
  it('validates a complete property record', () => {
    const res = propertyFormSchema.safeParse({
      title: 'Luxury 4 BHK Builder Floor',
      slug: 'luxury-4-bhk-builder-floor-sector-39',
      description: 'Brand new stilt + 4 builder floor near Medanta Hospital.',
      transaction_type: 'BUY',
      property_type: 'BUILDER_FLOOR',
      status: 'PUBLISHED',
      price_amount: 32_000_000,
      area_size: 263,
      area_unit: 'sq.yd',
      bedrooms: 4,
      bathrooms: 4,
      possession_status: 'Ready to Move',
      sector: 'Sector 39',
      location: 'HUDA Sector 39',
      rera_id: null,
      images: ['/photos/sample-3.svg'],
      amenities: ['Lift', 'Stilt Parking'],
      video_url: null,
      featured: true,
      is_sample: false,
    });
    expect(res.success).toBe(true);
  });
});
