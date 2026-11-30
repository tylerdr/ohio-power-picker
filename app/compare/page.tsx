import Link from 'next/link';
import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';
import CompareContent from '@/components/compare-content';
import EmailCapture from '@/components/email-capture';
import { getSuppliersForUtility } from '@/lib/data';
import { utilityMap } from '@/lib/utilities';

export default function ComparePage({
  searchParams
}: {
  searchParams?: { zip?: string | string[]; utility?: string | string[] };
}) {
  const zip = typeof searchParams?.zip === 'string' ? searchParams.zip.trim() : '';
  const utilityId = typeof searchParams?.utility === 'string' ? searchParams.utility : '';
  const utility = Object.prototype.hasOwnProperty.call(utilityMap, utilityId) ? utilityMap[utilityId] : undefined;

  if (!utility) {
    return (
      <main className="pb-16">
        <SiteHeader zip={zip} utility={utilityId} />
        <section className="px-5 pt-12 md:px-10">
          <div className="mx-auto max-w-3xl rounded-3xl border border-white/60 bg-white/70 p-8 text-center shadow-card backdrop-blur">
            <h1 className="text-2xl font-semibold text-ink" style={{ fontFamily: 'var(--font-fraunces), serif' }}>
              Start with your zip code and utility
            </h1>
            <p className="mt-3 text-sm text-ink/70">
              We need your utility to match you with the right suppliers.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-sea px-5 py-2 text-sm font-semibold text-white"
            >
              Go to homepage
            </Link>
          </div>
        </section>
        <section className="px-5 pt-10 md:px-10">
          <div className="mx-auto max-w-6xl">
            <EmailCapture />
          </div>
        </section>
        <SiteFooter />
      </main>
    );
  }

  const rawSuppliers = getSuppliersForUtility(utilityId);

  return (
    <main className="pb-16">
      <SiteHeader zip={zip} utility={utilityId} />
      <CompareContent
        utility={{
          id: utility.id,
          name: utility.name,
          serviceArea: utility.serviceArea,
          priceToCompare: utility.priceToCompare,
        }}
        rawSuppliers={rawSuppliers}
        zip={zip}
      />
      <section className="px-5 pt-10 md:px-10">
        <div className="mx-auto max-w-6xl">
          <EmailCapture />
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
