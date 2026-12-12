import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { reconcile } from '../lib/broker-reconciliation/reconcile.mjs';

const read = file => JSON.parse(readFileSync(new URL('../public/broker-reconciliation/' + file, import.meta.url)));
const scope = read('scope.json');
const initial = read('dispositions-initial.json');
const corrected = read('dispositions-corrected.json');

test('initial file traces missing evidence, conflicts, missing matches, orphan and cutoff misses', () => {
  const r = reconcile(scope, initial);
  assert.deepEqual([r.met, r.open, r.upper, r.required, r.total], [3, 3, 6, 6, 8]);
  assert.match(r.verdict, /Resolve exceptions/);
  assert.equal(r.rows[3].issue, 'Missing record reference');
  assert.deepEqual(r.rows[4].dispositions.map(e => e.row), [5, 6]);
  assert.equal(r.rows[4].issue, 'Conflicting dispositions');
  assert.equal(r.rows[5].issue, 'Missing disposition');
  assert.equal(r.rows[6].issue, 'Completed after cutoff');
  assert.equal(r.rows[7].issue, 'Documented decline');
  assert.deepEqual(r.orphans, [{item:'DEMO-60', rows:[7]}]);
});
test('corrected export meets exactly six without crediting late or declined work', () => {
  const r = reconcile(scope, corrected);
  assert.deepEqual([r.met, r.open, r.upper, r.required, r.orphans.length], [6, 0, 6, 6, 0]);
  assert.match(r.verdict, /meets the renewal/);
  assert.equal(corrected.corrections.length, 3);
});
test('an identical repeated outcome cannot increase the count; an opposite outcome stays open', () => {
  const r = reconcile(scope, {rows:[...corrected.rows,corrected.rows[0],{...corrected.rows[1],status:'declined'}]});
  assert.deepEqual([r.met, r.open], [5, 1]);
  assert.deepEqual(r.rows[0].dispositions.map(e => e.row), [1, 9]);
});
for (const patch of [{date:'2026-02-31'}, {date:'2026-09-30'}, {status:'closed?'}, {evidence:' '}]) {
  test('unusable supporting record stays unresolved: ' + JSON.stringify(patch), () => {
    const rows=corrected.rows.map((r,i)=>i===0?{...r,...patch}:r);
    assert.equal(reconcile(scope,{rows}).rows[0].status,'unresolved');
  });
}
test('duplicate source or control total mismatch blocks even a seemingly positive renewal result', () => {
  for (const bad of [{...scope, rows:[...scope.rows,scope.rows[0]]},{...scope, expectedUnique:9}]) {
    assert.match(reconcile(bad,corrected).verdict,/^Hold/);
  }
});
test('missed target and cutoff equality are handled independently', () => {
  const rows=corrected.rows.map((r,i)=>i===0?{...r,date:scope.cutoff}:r);
  assert.equal(reconcile(scope,{rows}).rows[0].status,'met');
  assert.match(reconcile({...scope,requiredPercent:90},{rows}).verdict,/falls short/);
});

test('every correction receipt resolves to the claimed original and revised row identities', () => {
  const old = reconcile(scope, initial);
  const revised = reconcile(scope, corrected);
  for (const receipt of corrected.corrections) {
    const priorKeys = receipt.priorRows.map(row => initial.rows[row - 1].item);
    const newKeys = receipt.revisedRows.map(row => corrected.rows[row - 1].item);
    assert.ok(priorKeys.length > 0);
    assert.ok(newKeys.length > 0 && newKeys.every(key => key === receipt.item));
    const oldItem = old.rows.find(row => row.item === receipt.item);
    if (oldItem.dispositions.length) {
      assert.deepEqual(receipt.priorRows, oldItem.dispositions.map(entry => entry.row));
    } else {
      assert.ok(old.orphans.some(entry => entry.item === priorKeys[0] && entry.rows.includes(receipt.priorRows[0])));
    }
    assert.equal(oldItem.status, 'unresolved');
    assert.equal(revised.rows.find(row => row.item === receipt.item).status, 'met');
  }
});
