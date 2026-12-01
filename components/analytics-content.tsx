'use client';

import { useMemo, useState } from 'react';
import RateChart from '@/components/rate-chart';
import SeasonalChart from '@/components/seasonal-chart';
import ScenarioCalculator from '@/components/scenario-calculator';
import { formatRate } from '@/lib/utils';
import type { HistoricalRate } from '@/lib/types';

const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type RateChartPoint = HistoricalRate & { avgPtcRate: number };

type Props = {
  data: HistoricalRate[];
};

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

const formatMonthYear = (period: string) => {
  const [year, month] = period.split('-');
  const monthIndex = Number(month) - 1;
  return `${monthLabels[monthIndex]} ${year}`;
};

export default function AnalyticsContent({ data }: Props) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [usageKwh, setUsageKwh] = useState(1000);
  const [planType, setPlanType] = useState<'fixed' | 'variable'>('fixed');
  const [fixedRateCents, setFixedRateCents] = useState(6.49);

  const chartData = useMemo<RateChartPoint[]>(() => {
    return data.map((item) => {
      const ptcValues = Object.values(item.priceToCompare);
      const avgPtcRate = ptcValues.length ? average(ptcValues) : item.avgFixedRate;
      return { ...item, avgPtcRate };
    });
  }, [data]);

  const last12 = chartData.slice(-12);

  const seasonalData = useMemo(() => {
    const totals = Array.from({ length: 12 }, () => 0);
    const counts = Array.from({ length: 12 }, () => 0);

    chartData.forEach((item) => {
      const monthIndex = Number(item.period.split('-')[1]) - 1;
      totals[monthIndex] += item.avgVariableRate;
      counts[monthIndex] += 1;
    });

    return totals.map((total, index) => ({
      month: monthLabels[index],
      value: total / counts[index]
    }));
  }, [chartData]);

  const variableCheaperCount = useMemo(
    () => chartData.filter((item) => item.avgVariableRate < item.avgFixedRate).length,
    [chartData]
  );

  const highestVariable = useMemo(() => {
    return chartData.reduce((current, item) =>
      item.avgVariableRate > current.avgVariableRate ? item : current
    );
  }, [chartData]);

  const archiveStart = formatMonthYear(chartData[0].period);
  const archiveEnd = formatMonthYear(chartData[chartData.length - 1].period);
  const exampleStart = formatMonthYear(last12[0].period);

  return (
    <>
      <section className="px-5 pt-10 md:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-3xl border border-white/60 bg-white/70 p-8 shadow-card backdrop-blur">
            <h1
              className="text-3xl font-semibold text-ink md:text-4xl"
              style={{ fontFamily: 'var(--font-fraunces), serif' }}
            >
              Compare fixed and variable electricity rates
            </h1>
            <p className="mt-3 text-sm text-ink/70">
              This fictional series covers {archiveStart} through {archiveEnd}. The archive gives no supplier verification date.
              Current prices and contract terms are unknown.
            </p>
            <a
              href="https://github.com/tylerdr/ohio-power-picker/blob/e1fde0881875a4c63995af608250e6c71c384cf2/data/historical-rates.json"
              className="mt-2 inline-block text-sm font-semibold text-sea underline"
            >
              View the archived example data
            </a>

            <div className="mt-6 overflow-x-auto">
              <RateChart
                data={chartData}
                activeIndex={activeIndex}
                onActiveIndexChange={setActiveIndex}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pt-10 md:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-3xl border border-white/60 bg-white/70 p-8 shadow-card backdrop-blur">
            <h2
              className="text-2xl font-semibold text-ink"
              style={{ fontFamily: 'var(--font-fraunces), serif' }}
            >
              Compare energy charges over a fixed term
            </h2>
            <p className="mt-3 text-sm text-ink/70">
              Use the {exampleStart} through {archiveEnd} example to compare the same monthly usage over different fixed terms.
            </p>

            <div className="mt-6">
              <ScenarioCalculator
                recentRates={last12}
                usageKwh={usageKwh}
                onUsageChange={setUsageKwh}
                planType={planType}
                onPlanTypeChange={setPlanType}
                fixedRateCents={fixedRateCents}
                onFixedRateChange={setFixedRateCents}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pt-10 md:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-3xl border border-white/60 bg-white/70 p-8 shadow-card backdrop-blur">
            <h2
              className="text-2xl font-semibold text-ink"
              style={{ fontFamily: 'var(--font-fraunces), serif' }}
            >
              Monthly pattern in the example
            </h2>
            <p className="mt-3 text-sm text-ink/70">
              Each bar averages the variable rate for that calendar month across {archiveStart} through {archiveEnd}.
            </p>

            <div className="mt-6">
              <SeasonalChart data={seasonalData} />
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pt-10 md:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-3xl border border-white/60 bg-white/70 p-8 shadow-card backdrop-blur">
            <h2
              className="text-2xl font-semibold text-ink"
              style={{ fontFamily: 'var(--font-fraunces), serif' }}
            >
              Across the archived series
            </h2>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-sky/60 p-5">
                <p className="text-xs uppercase text-ink/60">Variable vs Fixed</p>
                <p className="mt-2 text-2xl font-semibold text-ink">
                  {variableCheaperCount} out of {chartData.length} months
                </p>
                <p className="mt-1 text-sm text-ink/70">The example variable rate was lower than the example fixed rate.</p>
              </div>
              <div className="rounded-2xl bg-sun/20 p-5">
                <p className="text-xs uppercase text-ink/60">Highest example variable rate</p>
                <p className="mt-2 text-2xl font-semibold text-ink">
                  {formatRate(highestVariable.avgVariableRate)}
                </p>
                <p className="mt-1 text-sm text-ink/70">
                  {formatMonthYear(highestVariable.period)}.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
