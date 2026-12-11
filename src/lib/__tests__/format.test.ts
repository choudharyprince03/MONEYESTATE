import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppUrl,
  formatArea,
  formatIndianPrice,
  formatPricePerArea,
  resolvePropertyPhotoUrl,
  slugifyPropertyTitle,
} from '../format';

describe('formatIndianPrice', () => {
  it('formats crores for BUY listings', () => {
    expect(formatIndianPrice(75_000_000, 'BUY')).toBe('₹7.50 Cr');
    expect(formatIndianPrice(10_000_000, 'BUY')).toBe('₹1.00 Cr');
  });

  it('formats lakhs for BUY listings', () => {
    expect(formatIndianPrice(7_500_000, 'BUY')).toBe('₹75 Lakh');
    expect(formatIndianPrice(1_250_000, 'BUY')).toBe('₹12.50 Lakh');
  });

  it('formats RENT listings with / mo suffix', () => {
    expect(formatIndianPrice(135_000, 'RENT')).toBe('₹1.35 Lakh / mo');
    expect(formatIndianPrice(85_000, 'RENT')).toBe('₹85,000 / mo');
  });

  it('handles non-positive amounts gracefully', () => {
    expect(formatIndianPrice(0, 'BUY')).toBe('Price on Request');
    expect(formatIndianPrice(-500, 'RENT')).toBe('Price on Request');
  });
});

describe('slugifyPropertyTitle', () => {
  it('creates clean URL slugs with optional sector', () => {
    expect(slugifyPropertyTitle('DLF Almeda 4 BHK Floor', 'Sector 73')).toBe(
      'dlf-almeda-4-bhk-floor-sector-73',
    );
    expect(slugifyPropertyTitle('  Golf Course   Road Penthouse! ')).toBe(
      'golf-course-road-penthouse',
    );
  });
});

describe('buildWhatsAppUrl', () => {
  it('normalizes 10-digit Indian phone numbers and encodes text', () => {
    expect(buildWhatsAppUrl('9811012345', 'Hi, interested in Sector 39')).toBe(
      'https://wa.me/919811012345?text=Hi%2C%20interested%20in%20Sector%2039',
    );
  });

  it('keeps country code when already provided', () => {
    expect(buildWhatsAppUrl('+91 98110-12345', 'Hello')).toBe(
      'https://wa.me/919811012345?text=Hello',
    );
  });
});

describe('formatArea', () => {
  it('formats sq.ft and sq.yd with Indian grouping', () => {
    expect(formatArea(2450, 'sq.ft')).toBe('2,450 sq.ft');
    expect(formatArea(300, 'sq.yd')).toBe('300 sq.yd');
  });
});

describe('resolvePropertyPhotoUrl', () => {
  it('returns fallback photo when url is missing or empty', () => {
    expect(resolvePropertyPhotoUrl(undefined)).toBe('/photos/dlf-almeda-1.jpg');
    expect(resolvePropertyPhotoUrl(null)).toBe('/photos/dlf-almeda-1.jpg');
    expect(resolvePropertyPhotoUrl('')).toBe('/photos/dlf-almeda-1.jpg');
  });

  it('rewrites legacy sample-1..5.svg paths to .jpg', () => {
    expect(resolvePropertyPhotoUrl('/photos/sample-1.svg')).toBe('/photos/sample-1.jpg');
    expect(resolvePropertyPhotoUrl('/photos/sample-5.svg')).toBe('/photos/sample-5.jpg');
    expect(resolvePropertyPhotoUrl('https://cdn.example.com/photos/sample-3.svg?v=1')).toBe(
      'https://cdn.example.com/photos/sample-3.jpg?v=1',
    );
  });

  it('leaves other valid image urls untouched', () => {
    expect(resolvePropertyPhotoUrl('/photos/dlf-almeda-2.jpg')).toBe('/photos/dlf-almeda-2.jpg');
  });
});

describe('formatPricePerArea', () => {
  it('returns null for RENT listings or non-positive inputs', () => {
    expect(formatPricePerArea(135_000, 2450, 'sq.ft', 'RENT')).toBeNull();
    expect(formatPricePerArea(0, 2450, 'sq.ft', 'BUY')).toBeNull();
    expect(formatPricePerArea(45_000_000, 0, 'sq.yd', 'BUY')).toBeNull();
  });

  it('formats rates >= 1 Lakh in L / unit', () => {
    expect(formatPricePerArea(45_000_000, 300, 'sq.yd', 'BUY')).toBe('₹1.50 L / sq.yd');
  });

  it('formats rates < 1 Lakh with Indian comma grouping', () => {
    expect(formatPricePerArea(35_000_000, 2500, 'sq.ft', 'BUY')).toBe('₹14,000 / sq.ft');
  });
});
