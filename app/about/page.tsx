import Link from 'next/link';
import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';
import { utilities } from '@/lib/utilities';
import { utilityPageConfigs } from '@/lib/utility-pages';
import { Button } from '@/components/ui/button';
import { rateSnapshotNotice } from '@/lib/rate-snapshot';

export default function AboutPage({
  searchParams
}: {
  searchParams?: { zip?: string; utility?: string };
}) {
  const zip = searchParams?.zip ? searchParams.zip.trim() : '';
  const utilityId = searchParams?.utility ?? '';
  const routeByUtilityId = Object.fromEntries(
    utilityPageConfigs.map((config) => [config.utilityId, config.slug])
  );

  return (
    <main className="pb-16">
      <SiteHeader zip={zip} utility={utilityId} />
      <section className="px-5 pt-10 md:px-10">
        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl border border-white/60 bg-white/70 p-8 shadow-card backdrop-blur">
            <p className="text-xs uppercase tracking-[0.2em] text-ink/50">About</p>
            <h1 className="mt-4 text-3xl font-semibold text-ink" style={{ fontFamily: 'var(--font-fraunces), serif' }}>
              Ohio electricity choice, simplified.
            </h1>
            <p className="mt-4 text-base text-ink/70">
              Ohio has a deregulated electricity market. Your utility still delivers power, but you can choose the supplier that provides the energy. The default utility rate is called the “Price to Compare.”
            </p>
            <p className="mt-4 text-base text-ink/70">
              Ohio Power Picker compares an archived supplier snapshot against stored utility benchmarks to help you screen plan structures and fees before verifying current offers.
            </p>
          </div>
          <div className="rounded-3xl border border-white/60 bg-white/70 p-8 shadow-card backdrop-blur">
            <h2 className="text-xl font-semibold text-ink" style={{ fontFamily: 'var(--font-fraunces), serif' }}>
              Utility Territories
            </h2>
            <p className="mt-2 text-sm text-ink/70">
              These are the primary Ohio service territories supported in the MVP.
            </p>
            <ul className="mt-4 grid gap-3 text-sm text-ink/80">
              {utilities.map((utility) => (
                <li key={utility.id} className="rounded-2xl bg-mist p-4">
                  <p className="font-semibold text-ink">
                    {routeByUtilityId[utility.id] ? (
                      <Link href={`/rates/${routeByUtilityId[utility.id]}`} className="hover:text-sea">
                        {utility.name}
                      </Link>
                    ) : (
                      utility.name
                    )}
                  </p>
                  <p className="text-xs text-ink/60">{utility.serviceArea}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section className="px-5 pt-10 md:px-10">
        <div className="mx-auto max-w-6xl rounded-3xl border border-white/60 bg-white/70 p-8 shadow-card backdrop-blur">
          <h2 className="text-xl font-semibold text-ink" style={{ fontFamily: 'var(--font-fraunces), serif' }}>
            Data & methodology
          </h2>
          <div className="mt-4 grid gap-4 text-sm text-ink/70 md:grid-cols-2">
            <p>
              {rateSnapshotNotice}
            </p>
            <p>
              The archived snapshot is separate from the fictional comparison lab below. The lab uses invented tariffs and usage to explain costs; it does not establish current availability or achievable savings.
            </p>
          </div>
          <p className="mt-6 text-sm text-ink/70">Explore how monthly fees, introductory rates and contract terms change costs using wholly fictional examples.</p>
          <Button asChild variant="outline" className="mt-3"><Link href="/comparison-lab">Open the free fictional comparison lab</Link></Button>
        </div>
      </section>
      <section aria-labelledby="broker-tools" className="px-5 pt-10 md:px-10">
        <div className="mx-auto max-w-6xl rounded-3xl border border-white/60 bg-white/70 p-8 shadow-card backdrop-blur">
          <h2 id="broker-tools" className="scroll-mt-24 text-xl font-semibold text-ink" style={{ fontFamily: 'var(--font-fraunces), serif' }}>
            Broker referral tools
          </h2>
          <h3 className="mt-5 text-lg font-semibold text-ink">Which jobs on the supplier’s service statement count toward renewal?</h3>
          <p className="mt-2 text-sm text-ink/70">The fictional October statement lists job DEMO-05 as both completed and declined. Trace the two entries to the desk’s correction and download the exception register.</p>
          <Button asChild variant="outline" className="mt-3"><Link href="/broker-reconciliation">Review the free sample statement</Link></Button>
          <h3 className="mt-5 text-lg font-semibold text-ink">Which source produced more eligible commercial inquiries?</h3>
          <p className="mt-2 text-sm text-ink/70">Use the free workbook in Excel or LibreOffice to compare two sources of Ohio Edison commercial electricity inquiries. Enter aggregate counts privately and see whether calls with unknown sources could change the result.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button asChild variant="outline" className="h-auto min-h-10 max-w-full whitespace-normal py-2 text-center"><a href="/electric-referral-review.xlsx" download>Download the source comparison workbook</a></Button>
            <Button asChild variant="link" className="h-auto min-h-10 max-w-full whitespace-normal py-2 text-center"><a href="/commercial-referral-example.pdf">See the fictional before-and-after example (PDF)</a></Button>
          </div>
          <div className="mt-6 border-t pt-4">
            <h3 className="text-lg font-semibold text-ink">Can you measure completed analyses from a referral page?</h3>
            <p className="mt-2 text-sm text-ink/70">Use the worksheet to check how many qualifying inquiries received a completed analysis by your cutoff.</p>
            <Button asChild variant="outline" className="mt-3 h-auto min-h-10 max-w-full whitespace-normal py-2 text-center"><a href="/referral-measurement-worksheet.md" download>Download the referral measurement worksheet</a></Button>
          </div>
          <div className="mt-6 border-t pt-4">
            <h3 id="broker-price-intent" className="scroll-mt-24 text-lg font-semibold text-ink">Would your brokerage pay $500 for a referral-page assessment?</h3>
            <p className="mt-2 text-sm text-ink/70">Comparison notes are free. The proposed one-time assessment would review one referral page in one Ohio utility territory over one reporting period. Read the fictional memo, then use the offline worksheet to decide whether a report documenting missing evidence would be worth $500 to your brokerage.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Button asChild variant="outline" className="h-auto min-h-10 max-w-full whitespace-normal py-2 text-center"><a href="/referral-decision-sample.md" download>Download a fictional assessment</a></Button>
              <Button asChild variant="outline" className="h-auto min-h-10 max-w-full whitespace-normal py-2 text-center"><a href="/broker-price-intent.md" download>Download the broker decision worksheet</a></Button>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
