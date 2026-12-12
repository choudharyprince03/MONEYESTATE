import type {
  ExplorerFilters,
  SocietyConfig,
  SocietyWithConfigs,
} from '../../types/explorer';
import { buildWhatsAppUrl } from '../format';
import { serializeExplorerUrl } from './filterEngine';

function getSiteOrigin(): string {
  const configured = import.meta.env.VITE_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return '';
}

function formatBudgetLabel(filters: ExplorerFilters): string {
  const unit = filters.mode === 'buy' ? 'Cr' : 'K/mo';
  if (filters.budgetMin !== null && filters.budgetMax !== null) {
    return `₹${filters.budgetMin}–${filters.budgetMax} ${unit}`;
  }
  if (filters.budgetMax !== null) {
    return `Up to ₹${filters.budgetMax} ${unit}`;
  }
  if (filters.budgetMin !== null) {
    return `₹${filters.budgetMin}+ ${unit}`;
  }
  return 'Flexible';
}

function formatBhkLabel(filters: ExplorerFilters): string {
  if (filters.bhk.length === 0) return 'Any';
  return `${filters.bhk.join(' / ')} BHK`;
}

/**
 * Generates a full Shareable Family Board URL on `/explore` using
 * `VITE_SITE_URL` or `window.location.origin`.
 */
export function buildShareableBoardUrl(params: {
  filters: ExplorerFilters;
  shortlistIds: string[];
  compareIds?: string[];
  focusId?: string | null;
}): string {
  const query = serializeExplorerUrl(
    params.filters,
    params.shortlistIds,
    params.compareIds ?? [],
    params.focusId ?? null,
  ).toString();
  const origin = getSiteOrigin();
  return query ? `${origin}/explore?${query}` : `${origin}/explore`;
}

/**
 * Formats a concise WhatsApp inquiry message for a single society & active config.
 */
export function buildSocietyWhatsAppText(
  society: SocietyWithConfigs,
  config: SocietyConfig | null,
  filters: ExplorerFilters,
  boardUrl?: string,
): string {
  const modeLabel = filters.mode === 'buy' ? 'Buy' : 'Rent';
  const cfgPart = config
    ? `${config.bhk} BHK (${config.super_area_sqft.toLocaleString('en-IN')} sq ft)`
    : formatBhkLabel(filters);
  const link =
    boardUrl ??
    buildShareableBoardUrl({
      filters,
      shortlistIds: [society.id],
      focusId: society.id,
    });

  const lines = [
    `Hi MoneyEstate Desk, I'm exploring *${society.name}* (${society.sector}, ${society.corridor}) on your Gurgaon Finder:`,
    `• Intent: ${modeLabel} | Config: ${cfgPart}`,
  ];

  if (society.has_active_inventory && society.active_units_count > 0) {
    lines.push(
      `• Noted ${society.active_units_count} active unit(s) via MoneyEstate Desk`,
    );
  }
  if (link) {
    lines.push(`• Society Link: ${link}`);
  }
  lines.push('Please share available units, exact floor plans & live quotes.');
  return lines.join('\n');
}

/**
 * Formats a structured WhatsApp summary for a buyer's shortlist, capping
 * inline names at 5 so `wa.me` links never truncate on mobile browsers.
 */
export function buildShortlistWhatsAppText(
  societies: SocietyWithConfigs[],
  filters: ExplorerFilters,
  boardUrl: string,
): string {
  const modeLabel = filters.mode === 'buy' ? 'Buy' : 'Rent';
  const shown = societies.slice(0, 5);
  const remaining = societies.length - shown.length;

  const societyLines = shown.map((soc, idx) => {
    const activeTag =
      soc.has_active_inventory && soc.active_units_count > 0
        ? ' [Active Units]'
        : '';
    return `  ${idx + 1}. ${soc.name} (${soc.sector}, ${soc.corridor})${activeTag}`;
  });

  if (remaining > 0) {
    societyLines.push(`  + ${remaining} more in Family Board Link`);
  }

  return [
    "Hi MoneyEstate Desk, I'm exploring Gurgaon societies on your Finder:",
    `• Intent: ${modeLabel} | BHK: ${formatBhkLabel(filters)} | Budget: ${formatBudgetLabel(filters)}`,
    `• Shortlist (${societies.length}):`,
    ...societyLines,
    `• Family Board Link: ${boardUrl}`,
    'Please share available units, exact floor plans & best negotiated quotes.',
  ].join('\n');
}

/**
 * Formats a WhatsApp request for a combined site visit across 2–3 compared societies.
 */
export function buildCompareWhatsAppText(
  societies: SocietyWithConfigs[],
  filters: ExplorerFilters,
  boardUrl: string,
): string {
  const names = societies.map((s) => `${s.name} (${s.sector})`).join(', ');
  return [
    `Hi MoneyEstate Desk, I'd like to compare & schedule a combined site visit for (${societies.length}):`,
    `• Societies: ${names}`,
    `• Intent: ${filters.mode === 'buy' ? 'Buy' : 'Rent'} | BHK: ${formatBhkLabel(filters)} | Budget: ${formatBudgetLabel(filters)}`,
    `• Compare Link: ${boardUrl}`,
    'Please share floor plans and available viewing slots.',
  ].join('\n');
}

/**
 * Builds a `https://wa.me/...` URL reusing MoneyEstate's phone normalization helper.
 */
export function buildExplorerWhatsAppHref(phone: string, text: string): string {
  return buildWhatsAppUrl(phone, text);
}
