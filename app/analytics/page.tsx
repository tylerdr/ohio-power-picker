import type { Metadata } from 'next';
import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';
import AnalyticsContent from '@/components/analytics-content';
import historicalRates from '@/data/historical-rates.json';
import type { HistoricalRate } from '@/lib/types';

const title = 'Fixed-term electricity comparison';
const description = 'Compare modeled energy charges over a fixed term using archived fictional rates.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/analytics' },
  openGraph: { type: 'website', title, description, images: ['/og-image.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
};

export default function AnalyticsPage({
  searchParams
}: {
  searchParams?: { zip?: string; utility?: string };
}) {
  const zip = searchParams?.zip ? searchParams.zip.trim() : '';
  const utilityId = searchParams?.utility ?? '';

  return (
    <main className="pb-16">
      <SiteHeader zip={zip} utility={utilityId} />
      <AnalyticsContent data={historicalRates as HistoricalRate[]} />
      <SiteFooter />
    </main>
  );
}
