import { describeMonthlyDifference, monthlyEnergyCharge, monthlyRateDifference, rateSnapshot } from './rate-snapshot';
import { SITE_URL } from './site';
import type { Supplier } from './types';
import { formatCurrencyPrecise, formatRate } from './utils';

export type ComparisonInputs = {
  supplier: Supplier;
  utility: string;
  priceToCompare: number;
  estimatedKwh: number;
};

export function renderComparisonNotes({ supplier, utility, priceToCompare, estimatedKwh }: ComparisonInputs) {
  const usage = `${estimatedKwh.toLocaleString('en-US')} kWh`;
  const difference = monthlyRateDifference(priceToCompare, supplier.ratePerKwh, estimatedKwh);

  return [
    `# ${utility} comparison notes`,
    '',
    `## ${supplier.name}`,
    '',
    `Archived supplier snapshot dated ${rateSnapshot.supplierOffersLabel}. Source recorded by Ohio Power Picker: ${rateSnapshot.sourceName}.`,
    `Stored term: ${supplier.termMonths} months (${supplier.rateType}). Archive row ID: \`${supplier.id}\`.`,
    '',
    `Stored early termination fee field: ${formatCurrencyPrecise(supplier.earlyTerminationFee)}. Confirm whether a fee applies and how it is calculated in the written contract.`,
    ...(supplier.introRateMonths ? [`The archive flags a ${supplier.introRateMonths}-month introductory period. Verify the rate that follows it.`] : []),
    '',
    '## One month at the selected usage',
    '',
    `- Stored utility Price to Compare: ${usage} × ${formatRate(priceToCompare)} = ${formatCurrencyPrecise(monthlyEnergyCharge(priceToCompare, estimatedKwh))}.`,
    `- Stored supplier energy charge: ${usage} × ${formatRate(supplier.ratePerKwh)} = ${formatCurrencyPrecise(monthlyEnergyCharge(supplier.ratePerKwh, estimatedKwh))}.`,
    `- Rate-only difference: ${describeMonthlyDifference(difference)}.`,
    '',
    'Each amount is calculated from the stored rates and rounded to cents for display. The benchmark is a stored repository value with unverified effective dates. This calculation excludes monthly fees, cancellation fees, delivery charges and taxes. Future rates, eligibility and total bill cost remain unknown.',
    '',
    '## Check before deciding',
    '',
    `1. Look up the current residential benchmark for ${utility} at [PUCO Apples to Apples](${rateSnapshot.sourceUrl}). Record the rate, effective dates and date checked: ____.`,
    '2. Get the supplier’s written disclosure. Record its price, effective and renewal dates, monthly and cancellation fees, and eligibility: ____.',
    '3. Compare the same usage over dates covered by both sources. If a rate or required fee is missing, leave the total open. Decision and missing evidence: ____.',
    '',
    '[Archived supplier data](https://github.com/tylerdr/ohio-power-picker/blob/c548c1a52e5fd431a4b4b8dcc789ce04d60b211b/data/suppliers.json) · [Stored utility benchmarks](https://github.com/tylerdr/ohio-power-picker/blob/fdf9c8fd66ca960379117493b0cb765802b087bc/lib/utilities.ts)',
    '',
    `[Worked fictional renewal example](${SITE_URL}/comparison-lab?scenario=renewal) · [Optional broker price worksheet](${SITE_URL}/about#broker-price-intent)`,
    '',
  ].join('\n');
}
