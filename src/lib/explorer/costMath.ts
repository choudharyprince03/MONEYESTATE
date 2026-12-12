import {
  HARYANA_STAMP_DUTY_RATES,
  type BedroomVerdict,
  type CostBreakdown,
  type CostCalculatorInput,
  type Society,
  type SocietyConfig,
} from '../../types/explorer';

const INR_PER_CRORE = 10_000_000;
const INR_PER_THOUSAND = 1_000;
const REGISTRATION_FEE_INR = 50_000;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Calculates true all-in acquisition cost (Urban Gurugram MCG stamp duty,
 * registration, OC-gated GST), monthly EMI + maintenance outflow, and
 * gross/net rental yields.
 */
export function calculateAllInCost(input: CostCalculatorInput): CostBreakdown {
  const safePriceCr = Number.isFinite(input.ticketPriceCr)
    ? Math.max(0, input.ticketPriceCr)
    : 0;
  const ticketPriceInr = Math.round(safePriceCr * INR_PER_CRORE);

  const stampDutyPct = HARYANA_STAMP_DUTY_RATES[input.buyerType];
  const stampDutyInr = Math.round(ticketPriceInr * stampDutyPct);
  const registrationInr = ticketPriceInr > 0 ? REGISTRATION_FEE_INR : 0;

  const isOcReceivedReady =
    input.possessionStatus === 'ready_to_move' && input.ocStatus === 'received';
  const ocWarning =
    input.possessionStatus === 'ready_to_move' && input.ocStatus !== 'received';
  const estGstPct = isOcReceivedReady ? 0 : 0.05;
  const estGstInr = Math.round(ticketPriceInr * estGstPct);

  let gstNote: string;
  if (isOcReceivedReady) {
    gstNote = '0% GST (Ready to Move with OC received)';
  } else if (ocWarning) {
    gstNote = 'Est. 5% GST — OC pending/partial; verify tower OC with MoneyEstate Desk';
  } else {
    gstNote = 'Est. 5% GST (Under-construction / New launch)';
  }

  const totalAllInCostInr =
    ticketPriceInr + stampDutyInr + registrationInr + estGstInr;

  const downRatio = Math.min(1, Math.max(0, input.downPaymentPct / 100));
  const loanAmountInr = Math.round(ticketPriceInr * (1 - downRatio));

  const monthlyRate = Math.max(0, input.interestRatePct) / 100 / 12;
  const totalMonths = Math.max(1, Math.round(input.tenureYears * 12));

  let monthlyEmiInr = 0;
  if (loanAmountInr > 0) {
    if (monthlyRate === 0) {
      monthlyEmiInr = Math.round(loanAmountInr / totalMonths);
    } else {
      const factor = Math.pow(1 + monthlyRate, totalMonths);
      monthlyEmiInr = Math.round(
        (loanAmountInr * monthlyRate * factor) / (factor - 1),
      );
    }
  }

  const safeArea = Number.isFinite(input.superAreaSqft)
    ? Math.max(0, input.superAreaSqft)
    : 0;
  const safeMaintPsf = Number.isFinite(input.maintenancePsf)
    ? Math.max(0, input.maintenancePsf)
    : 0;
  const monthlyMaintenanceInr = Math.round(safeArea * safeMaintPsf);
  const totalMonthlyOutflowInr = monthlyEmiInr + monthlyMaintenanceInr;

  const annualRentInr = Math.max(0, input.monthlyRentK) * INR_PER_THOUSAND * 12;
  const annualMaintenanceInr = monthlyMaintenanceInr * 12;

  const grossRentYieldPct =
    ticketPriceInr > 0 ? round2((annualRentInr / ticketPriceInr) * 100) : 0;
  const netRentYieldPct =
    ticketPriceInr > 0
      ? round2(((annualRentInr - annualMaintenanceInr) / ticketPriceInr) * 100)
      : 0;

  return {
    ticketPriceInr,
    stampDutyPct,
    stampDutyInr,
    registrationInr,
    estGstPct,
    estGstInr,
    ocWarning,
    gstNote,
    totalAllInCostInr,
    loanAmountInr,
    monthlyEmiInr,
    monthlyMaintenanceInr,
    totalMonthlyOutflowInr,
    grossRentYieldPct,
    netRentYieldPct,
  };
}

/**
 * Classifies a configuration's smallest bedroom size into an ergonomic family verdict.
 */
export function getBedroomVerdict(smallestSqft: number): BedroomVerdict {
  if (smallestSqft >= 120) {
    return {
      tier: 'full_family',
      label: 'Full Family Room',
      summary: 'Fits Queen bed + 2-door wardrobe + study desk',
    };
  }
  if (smallestSqft >= 100) {
    return {
      tier: 'standard',
      label: 'Standard Bedroom',
      summary: 'Fits Queen bed + wardrobe cleanly',
    };
  }
  return {
    tier: 'compact',
    label: 'Compact Room',
    summary: 'Best suited as kids room or home office',
  };
}

/**
 * Computes per-configuration carpet efficiency (carpet / super area %) with
 * fallback to the society-level benchmark when a config is unavailable.
 */
export function getCarpetEfficiencyPct(
  config: Pick<SocietyConfig, 'super_area_sqft' | 'carpet_area_sqft'> | null | undefined,
  society: Pick<Society, 'carpet_efficiency_pct'>,
): number | null {
  if (
    config &&
    Number.isFinite(config.super_area_sqft) &&
    Number.isFinite(config.carpet_area_sqft) &&
    config.super_area_sqft > 0 &&
    config.carpet_area_sqft > 0
  ) {
    return Math.round((config.carpet_area_sqft / config.super_area_sqft) * 1000) / 10;
  }
  return society.carpet_efficiency_pct;
}
