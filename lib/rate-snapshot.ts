import { formatCurrencyPrecise } from './utils';

export const rateSnapshot = {
  supplierOffersAsOf: '2026-03-15',
  supplierOffersLabel: 'March 15, 2026',
  sourceName: 'PUCO Energy Choice Apples to Apples',
  sourceUrl: 'https://www.energychoice.ohio.gov/ApplestoApples.aspx',
} as const;

export const rateSnapshotNotice =
  'Supplier offers shown here come from a PUCO-sourced snapshot scraped March 15, 2026. Utility Price to Compare values in this app are static repository values and are not verified live. Confirm the current utility benchmark, supplier rate, term, fees, and eligibility with PUCO and the supplier before enrolling.';

// The archived rates and benchmarks are recorded in hundredths of a cent per kWh.
const archivedRateUnits = (dollarsPerKwh: number) => Math.round(dollarsPerKwh * 10_000);

export function monthlyEnergyCharge(rate: number, monthlyKwh: number) {
  return archivedRateUnits(rate) * monthlyKwh / 10_000;
}

export function monthlyRateDifference(benchmark: number, rate: number, monthlyKwh: number) {
  return (archivedRateUnits(benchmark) - archivedRateUnits(rate)) * monthlyKwh / 10_000;
}

export function describeMonthlyDifference(difference: number) {
  if (Math.abs(difference) < 0.005) return 'Equal to stored PTC for one month';
  const amount = formatCurrencyPrecise(Math.abs(difference));
  const direction = difference > 0 ? 'below' : 'above';
  return `${amount} ${direction} stored PTC for one month`;
}
