import scope from '@/public/broker-reconciliation/scope.json';
import initial from '@/public/broker-reconciliation/dispositions-initial.json';
import corrected from '@/public/broker-reconciliation/dispositions-corrected.json';
import { reconcile } from './reconcile.mjs';

export type Revision = 'initial' | 'corrected';
export function isRevision(value: unknown): value is Revision {
  return value === 'initial' || value === 'corrected';
}
export function review(revision: Revision) {
  const file = revision === 'initial' ? initial : corrected;
  return { scope, revision, corrections: revision === 'corrected' ? corrected.corrections : [], ...reconcile(scope, file) };
}
export function evidenceText(entry: {row: number; data: {status: string; date: string; evidence: string}}) {
  return 'Row ' + entry.row + ' · ' + entry.data.status + ' · ' + entry.data.date + ' · ' + (entry.data.evidence || 'reference missing');
}
export function renderReport(revision: Revision) {
  const r = review(revision);
  return [
    '# Fictional commercial desk renewal review', '',
    'Cycle: ' + r.scope.cycle + '. Cutoff: ' + r.scope.cutoff + '.',
    'Sources: scope.json and dispositions-' + revision + '.json. Row numbers are one-based positions in each file’s rows array.',
    'Rule: at least ' + r.scope.requiredPercent + '% of the agreed items must have a referenced completion dated on or before the cutoff.',
    'Decision: ' + r.verdict, ...r.scopeErrors,
    'Confirmed: ' + r.met + '. Maximum supported if every unresolved item qualifies: ' + r.upper + '. Required: ' + r.required + ' of ' + r.total + '.', '',
    ...r.rows.map(row => [
      '## ' + row.item + ' — ' + row.issue,
      'Scope rows: ' + row.sourceRows.join(', ') + '.',
      row.dispositions.map(evidenceText).join('\n') || 'No matching disposition.',
      row.action, ''
    ].join('\n')),
    '## Recorded corrections', ...(r.corrections.length ? r.corrections : ['Initial export.']), '',
    '## Unmatched disposition rows',
    ...r.orphans.map(o => o.item + ' · rows ' + o.rows.join(', ') + '. Excluded. Both file owners must establish the correct match.'),
    ...(r.orphans.length ? [] : ['None.']), '',
    'Acceptance: reproduce the count against these exact file revisions, resolve or accept each exception, and record the reviewer’s decision separately. This fictional criterion covers service performance only. No contract renewal is authorized.'
  ].join('\n');
}
