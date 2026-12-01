'use client';

import { useState } from 'react';
import { formatCurrencyPrecise, formatRate } from '@/lib/utils';
import type { HistoricalRate } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

const terms = [3, 6, 12] as const;
type Term = typeof terms[number];

type Props = {
  recentRates: HistoricalRate[];
  usageKwh: number;
  onUsageChange: (value: number) => void;
  planType: 'fixed' | 'variable';
  onPlanTypeChange: (value: 'fixed' | 'variable') => void;
  fixedRateCents: number;
  onFixedRateChange: (value: number) => void;
};

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short', year: 'numeric', timeZone: 'UTC'
});
const formatPeriod = (period: string) => monthFormatter.format(new Date(period + '-01T00:00:00Z'));

const money = (cents: number) => formatCurrencyPrecise(cents / 100);
const difference = (cents: number) => cents === 0 ? '$0.00 (tie)' : (cents > 0 ? '+' : '') + money(cents);

function energyChargeCents(centsPerKwh: number, usageKwh: number) {
  // Rates are specified to hundredths of a cent per kWh. Round the monthly charge once.
  const hundredths = Math.round(centsPerKwh * 100);
  return Math.floor((hundredths * usageKwh + 50) / 100);
}

export function calculateTermComparison(recentRates: HistoricalRate[], usageKwh: number, fixedRateCents: number, termMonths: Term) {
  const fixedMonthlyCents = energyChargeCents(fixedRateCents, usageKwh);
  let fixedCents = 0;
  let variableCents = 0;
  const rows = recentRates.slice(0, termMonths).map(({ period, avgVariableRate }) => {
    const variableMonthlyCents = energyChargeCents(avgVariableRate * 100, usageKwh);
    fixedCents += fixedMonthlyCents;
    variableCents += variableMonthlyCents;
    return {
      period, avgVariableRate, fixedCents: fixedMonthlyCents, variableCents: variableMonthlyCents,
      differenceCents: variableMonthlyCents - fixedMonthlyCents,
      fixedRunningCents: fixedCents, variableRunningCents: variableCents
    };
  });
  return { rows, fixedCents, variableCents, differenceCents: variableCents - fixedCents, omittedMonths: recentRates.length - rows.length };
}

export default function ScenarioCalculator({
  recentRates, usageKwh, onUsageChange, planType, onPlanTypeChange, fixedRateCents, onFixedRateChange
}: Props) {
  const [termMonths, setTermMonths] = useState<Term>(3);
  const [rateDraft, setRateDraft] = useState<string | null>(null);
  const validRate = rateDraft === null || (rateDraft.trim() !== '' && Number(rateDraft) === fixedRateCents);
  const result = calculateTermComparison(recentRates, usageKwh, fixedRateCents, termMonths);
  const { rows, omittedMonths } = result;

  return (
    <div className="space-y-6">
      <p className="text-sm text-ink/70">This archived fictional example models supply energy only. It excludes delivery, taxes and fees.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-sea/10 bg-mist p-4">
          <p className="text-xs uppercase text-ink/60">Modeled monthly usage</p>
          <p className="mt-2 text-2xl font-semibold text-ink">{usageKwh.toLocaleString()} kWh</p>
          <Slider
            aria-label="Modeled monthly usage in kWh"
            min={500} max={2000} step={50} value={[usageKwh]}
            onValueChange={([value]) => { if (value !== undefined) onUsageChange(value); }}
            className="mt-4 w-full [&>span]:bg-sea/20 [&>span>span]:bg-sea [&_[role=slider]]:border-sea/50"
          />
          <div className="mt-2 flex justify-between text-xs text-ink/50">
            <span>500 kWh</span><span>2,000 kWh</span>
          </div>
          <Label htmlFor="fixed-rate-input" className="mt-4 block text-xs uppercase text-ink/60">
            Modeled fixed rate (¢/kWh)
          </Label>
          <Input
            id="fixed-rate-input" type="number" required min={4} max={15} step={0.01}
            value={rateDraft ?? fixedRateCents}
            onChange={(event) => {
              const input = event.currentTarget;
              setRateDraft(input.value);
              if (input.validity.valid) onFixedRateChange(input.valueAsNumber);
            }}
            onBlur={() => { if (validRate) setRateDraft(null); }}
            aria-invalid={!validRate}
            className="mt-2 h-auto w-full rounded-2xl border-sea/20 bg-white px-3 py-2 text-sm text-ink"
          />
        </div>
        <div className="space-y-5 rounded-2xl border border-sea/10 bg-mist p-4">
          <fieldset>
            <legend className="text-xs uppercase text-ink/60">Fixed term</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {terms.map((term) => (
                <Button key={term} type="button" variant={termMonths === term ? 'default' : 'outline'}
                  onClick={() => setTermMonths(term)} aria-pressed={termMonths === term}>
                  {term} months
                </Button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-xs uppercase text-ink/60">Show running total for</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(['fixed', 'variable'] as const).map((plan) => (
                <Button key={plan} type="button" variant={planType === plan ? 'default' : 'outline'}
                  onClick={() => onPlanTypeChange(plan)} aria-pressed={planType === plan}>
                  {plan === 'fixed' ? 'Fixed' : 'Variable'}
                </Button>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      {!validRate ? <p role="status">Enter a fixed rate from 4 to 15 ¢/kWh with up to two decimal places.</p> : rows.length > 0 && (
        <>
          <section id="term-results" aria-labelledby="term-result-heading" aria-live="polite" className="rounded-2xl bg-sky/60 p-4">
            <h3 id="term-result-heading" className="font-semibold text-ink">
              {formatPeriod(rows[0].period)} – {formatPeriod(rows[rows.length - 1].period)} · {rows.length} comparable months
            </h3>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <div><dt>Fixed total</dt><dd className="font-semibold">{money(result.fixedCents)}</dd></div>
              <div><dt>Variable total</dt><dd className="font-semibold">{money(result.variableCents)}</dd></div>
              <div><dt>Variable minus fixed</dt><dd className="font-semibold">{difference(result.differenceCents)}</dd></div>
            </dl>
            {omittedMonths > 0 && (
              <p className="mt-3 text-sm text-ink/70">
                Full-year comparison unavailable. The fixed renewal rate is unknown for the remaining {omittedMonths} months.
                The totals and table cover only the selected term.
              </p>
            )}
          </section>

          <div className="overflow-x-auto rounded-2xl border border-sea/10 bg-white">
            <table className="min-w-[640px] w-full text-left text-sm">
              <caption className="sr-only">Monthly modeled energy charges during the selected fixed term</caption>
              <thead className="bg-mist text-xs uppercase text-ink/60">
                <tr>
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3">Variable rate</th>
                  <th className="px-4 py-3">Variable cost</th>
                  <th className="px-4 py-3">Fixed cost</th>
                  <th className="px-4 py-3">Variable minus fixed</th>
                  <th className="px-4 py-3">{planType === 'fixed' ? 'Fixed' : 'Variable'} running total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sea/10">
                {rows.map((row) => (
                  <tr key={row.period}>
                    <th scope="row" className="px-4 py-3 font-semibold text-ink">{formatPeriod(row.period)}</th>
                    <td className="px-4 py-3">{formatRate(row.avgVariableRate)}</td>
                    <td className="px-4 py-3">{money(row.variableCents)}</td>
                    <td className="px-4 py-3">{money(row.fixedCents)}</td>
                    <td className="px-4 py-3">{difference(row.differenceCents)}</td>
                    <td className="px-4 py-3">{money(planType === 'fixed' ? row.fixedRunningCents : row.variableRunningCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
