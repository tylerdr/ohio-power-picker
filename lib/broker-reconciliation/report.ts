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
  const result = reconcile(scope, file);
  const before = reconcile(scope, initial);
  const corrections = revision === 'corrected' ? corrected.corrections.map(receipt => {
    const prior = before.rows.find(row => row.item === receipt.item)!;
    const revised = result.rows.find(row => row.item === receipt.item)!;
    return {
      ...receipt, priorFinding: prior.issue, revisedFinding: revised.issue,
      priorEvidence: receipt.priorRows.map(row => ({ row, data: initial.rows[row - 1] })),
      revisedEvidence: receipt.revisedRows.map(row => ({ row, data: corrected.rows[row - 1] })),
    };
  }) : [];
  return { scope, revision, corrections, needed: Math.max(0, result.required - result.met), ...result };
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
    '## Correction register',
    ...(r.corrections.length ? r.corrections.map(c => [
      c.item + ' — ' + c.priorFinding + ' → ' + c.revisedFinding,
      'Original dispositions-initial.json: ' + c.priorEvidence.map(e => e.data.item + ' · ' + evidenceText(e)).join(' / '),
      'Revised dispositions-corrected.json: ' + c.revisedEvidence.map(e => e.data.item + ' · ' + evidenceText(e)).join(' / '),
      c.explanation, ''
    ].join('\n')) : ['Initial export. ' + r.needed + ' additional documented completions needed for the criterion.']), '',
    '## Unmatched disposition rows',
    ...r.orphans.map(o => o.item + ' · rows ' + o.rows.join(', ') + '. Excluded. Both file owners must establish the correct match.'),
    ...(r.orphans.length ? [] : ['None.']), '',
    'Acceptance: reproduce the count against these exact file revisions, resolve or accept each exception, and record the reviewer’s decision separately. This fictional criterion covers service performance only. No contract renewal is authorized.'
  ].join('\n');
}
