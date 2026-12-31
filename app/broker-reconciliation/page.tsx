import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { evidenceText, isRevision, review } from '@/lib/broker-reconciliation/report';

export const metadata = {
  title: 'Service desk renewal review | Ohio Power Picker',
  description: 'Reconcile a fictional supplier’s October service statement against a broker’s work list. Trace disputed jobs to their source rows and check the renewal target.',
};

export default function BrokerReconciliation({ searchParams }: { searchParams: { revision?: string | string[] } }) {
  const revision = searchParams.revision ?? 'initial';
  if (!isRevision(revision)) notFound();
  const r = review(revision);
  return (
    <main className="mx-auto max-w-5xl px-5 py-10 text-ink md:px-10">
      <Link className="text-sm text-sea underline" href="/about#broker-tools">Back to broker tools</Link>
      <h1 className="mt-5 font-serif text-4xl">Service desk renewal review</h1>
      <p className="mt-3 max-w-3xl">A broker is checking whether a contracted service desk met its October 2026 renewal target. Match the jobs on the supplier’s service statement to the agreed work list, then use the corrected export to resolve disputed entries. All records are fictional.</p>
      <nav aria-label="Export revision" className="my-6 flex flex-wrap gap-3">
        {(['initial', 'corrected'] as const).map(id => <Button asChild key={id} variant={id === revision ? 'default' : 'outline'}>
          <Link href={'/broker-reconciliation?revision=' + id} aria-current={id === revision ? 'page' : undefined}>{id === 'initial' ? 'Initial export' : 'Corrected export'}</Link>
        </Button>)}
      </nav>
      <section className="rounded-2xl border border-ink/15 bg-white p-6" aria-labelledby="renewal-decision">
        <p className="text-sm text-ink/70">{revision === 'initial' ? 'Initial' : 'Corrected'} disposition export · October 31 cutoff</p>
        <h2 id="renewal-decision" className="mt-2 text-2xl font-semibold">{r.verdict}</h2>
        <p className="mt-3"><strong>{r.met} of {r.total} documented on time.</strong> The target is {r.required} of {r.total} ({r.scope.requiredPercent}%). With {r.open} unresolved, the highest possible count is {r.upper}.</p>
        {r.needed > 0 && <p className="mt-2 text-sm">The desk would need evidence for {r.needed} more on-time completions to reach the target.</p>}
        <p className="mt-2 text-sm">An item counts once when its final completion has a dated record reference within the cycle. The broker retains the renewal decision.</p>
        <Button asChild variant="outline" className="mt-4 h-auto min-h-10 max-w-full whitespace-normal py-2 text-center"><a href={'/broker-reconciliation/report?revision=' + revision} download>Download decision and exception register</a></Button>
      </section>
      {r.corrections.length > 0 && <section className="mt-8"><h2 className="text-xl font-semibold">What the file owners corrected</h2><ul className="mt-2 divide-y divide-ink/15">{r.corrections.map(c => <li key={c.item} className="py-3">
        <h3 className="font-semibold">{c.item} · {c.priorFinding} → {c.revisedFinding}</h3>
        <p className="text-sm">{c.explanation}</p>
        <p className="mt-1 text-sm text-ink/75">Initial export: {c.priorEvidence.map(e => e.data.item + ' · ' + evidenceText(e)).join(' / ')}</p>
        <p className="text-sm text-ink/75">Corrected export: {c.revisedEvidence.map(e => e.data.item + ' · ' + evidenceText(e)).join(' / ')}</p>
      </li>)}</ul></section>}
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Trace each finding</h2>
        <p className="mt-2">Row numbers identify entries in the original files. An unmatched ID keeps its own entry until both owners confirm the match.</p>
        <p className="my-3 flex flex-wrap gap-4 text-sea underline"><a download href="/broker-reconciliation/scope.json">Download scope file</a><a download href={'/broker-reconciliation/dispositions-' + revision + '.json'}>Download disposition file</a></p>
        <ul className="divide-y divide-ink/15">{r.rows.map(row => <li key={row.item} className="py-3">
          <h3 className="font-semibold">{row.item} · {row.issue}</h3>
          <p className="text-sm">Scope row {row.sourceRows.join(', ')}. {row.dispositions.map(evidenceText).join(' / ') || 'No matching disposition.'}</p>
          <p className="mt-1 text-sm text-ink/75">{row.action}</p>
        </li>)}</ul>
        <h3 className="mt-4 font-semibold">Unmatched disposition rows</h3>
        {r.orphans.length ? r.orphans.map(o => <p key={o.item}>{o.item} · disposition row {o.rows.join(', ')}. Excluded from the count. Both file owners must establish the correct match.</p>) : <p>None.</p>}
      </section>
    </main>
  );
}
