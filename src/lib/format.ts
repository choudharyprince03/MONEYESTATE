import type { AreaUnit, TransactionType } from '../types/database';

const CRORE = 10_000_000;
const LAKH = 100_000;

/**
 * Formats an INR amount using Indian numbering (Cr / Lakh / comma-separated)
 * and appends `/ mo` for rental listings.
 */
export function formatIndianPrice(
  amount: number,
  transactionType: TransactionType,
): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Price on Request';
  }

  let formatted: string;
  if (amount >= CRORE) {
    formatted = `₹${(amount / CRORE).toFixed(2)} Cr`;
  } else if (amount >= LAKH) {
    const lakhs = amount / LAKH;
    const lakhText = Number.isInteger(lakhs) ? String(lakhs) : lakhs.toFixed(2);
    formatted = `₹${lakhText} Lakh`;
  } else {
    formatted = `₹${new Intl.NumberFormat('en-IN').format(Math.round(amount))}`;
  }

  return transactionType === 'RENT' ? `${formatted} / mo` : formatted;
}

/**
 * Generates a URL-safe slug from a property title and optional Gurugram sector.
 */
export function slugifyPropertyTitle(title: string, sector?: string): string {
  const parts = sector ? `${title} ${sector}` : title;
  return parts
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Builds a pre-filled `https://wa.me/...` URL for direct WhatsApp inquiries.
 */
export function buildWhatsAppUrl(phone: string, text: string): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    digits = `91${digits}`;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = `91${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/**
 * Formats property area size with Indian thousands separators and unit.
 */
export function formatArea(size: number, unit: AreaUnit): string {
  if (!Number.isFinite(size) || size <= 0) {
    return `0 ${unit}`;
  }
  return `${new Intl.NumberFormat('en-IN').format(size)} ${unit}`;
}

/**
 * Resolves a property photo URL, falling back to a default asset and
 * rewriting legacy sample SVGs to optimized JPEG photos.
 */
export function resolvePropertyPhotoUrl(url: string | undefined | null): string {
  if (!url) {
    return '/photos/dlf-almeda-1.jpg';
  }
  return url.replace(/\/photos\/sample-([1-5])\.svg/i, '/photos/sample-$1.jpg');
}

/**
 * Formats price per unit area for BUY listings when both price and area are positive.
 */
export function formatPricePerArea(
  priceAmount: number,
  areaSize: number,
  areaUnit: AreaUnit,
  transactionType: TransactionType,
): string | null {
  if (
    transactionType !== 'BUY' ||
    !Number.isFinite(priceAmount) ||
    !Number.isFinite(areaSize) ||
    priceAmount <= 0 ||
    areaSize <= 0
  ) {
    return null;
  }

  const rate = Math.round(priceAmount / areaSize);
  if (rate >= LAKH) {
    return `₹${(rate / LAKH).toFixed(2)} L / ${areaUnit}`;
  }
  return `₹${rate.toLocaleString('en-IN')} / ${areaUnit}`;
}
