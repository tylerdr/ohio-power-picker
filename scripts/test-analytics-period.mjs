import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import cheerio from 'cheerio';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

// Render the same TSX, components and stored series used by the Analytics entry.
const modules = new Map();
function load(file) {
  if (modules.has(file)) return modules.get(file);
  const nativeRequire = createRequire(path.resolve(file));
  function require(id) {
    if (id.startsWith('@/') || id.startsWith('./')) {
      const base = id.startsWith('@/') ? id.slice(2) : path.join(path.dirname(file), id);
      if (base.endsWith('.json')) return JSON.parse(fs.readFileSync(base, 'utf8'));
      for (const ext of ['.tsx', '.ts']) if (fs.existsSync(base + ext)) return load(base + ext);
    }
    return nativeRequire(id);
  }
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', js)(require, mod, mod.exports);
  modules.set(file, mod.exports);
  return mod.exports;
}

const { calculateTermComparison } = load('components/scenario-calculator.tsx');
const series = JSON.parse(fs.readFileSync('data/historical-rates.json', 'utf8'));
const year = series.slice(-12);

test('the modeled energy charges stop at the selected fixed term', () => {
  for (const [months, fixed, variable, difference, end] of [
    [3, 19470, 28450, 8980, '2025-03'],
    [6, 38940, 51430, 12490, '2025-06'],
    [12, 77880, 105520, 27640, '2025-12'],
  ]) {
    const result = calculateTermComparison(year, 1000, 6.49, months);
    assert.deepEqual([result.fixedCents, result.variableCents, result.differenceCents], [fixed, variable, difference]);
    assert.equal(result.omittedMonths, 12 - months);
    assert.equal(result.rows.length, months);
    assert.equal(result.rows[0].period, '2025-01');
    assert.equal(result.rows.at(-1).period, end);
    assert.equal(result.rows.at(-1).fixedRunningCents, fixed);
    assert.equal(result.rows.at(-1).variableRunningCents, variable);
  }
});

test('direction and equality survive changes to the buyer inputs', () => {
  const tied = year.map(row => ({ ...row, avgVariableRate: 0.0649 }));
  assert.equal(calculateTermComparison(tied, 500, 6.49, 3).differenceCents, 0);
  assert.equal(calculateTermComparison(tied, 500, 7.49, 3).differenceCents, -1500);
});

test('Analytics shows the fixture dates and withholds a full-year result on the initial three-month term', () => {
  const Analytics = load('components/analytics-content.tsx').default;
  const $ = cheerio.load(renderToStaticMarkup(React.createElement(Analytics, { data: series })));
  const text = $('body').text();
  assert.match(text, /fictional series covers Jan 2022 through Dec 2025/i);
  assert.match(text, /Jan 2025 through Dec 2025/);
  assert.match(text, /no supplier verification date/i);
  assert.equal($('a[href$="/data/historical-rates.json"]').length, 1);
  assert.doesNotMatch(text, /last 12 months|would have saved you|variable rates started cheaper/i);
  assert.match($('#term-results').text(), /Jan 2025 – Mar 2025/);
  assert.match($('#term-results').text(), /full-year comparison unavailable/i);
  assert.match($('#term-results').text(), /unknown for the remaining 9 months/i);
  assert.deepEqual($('#term-results dd').map((_, el) => $(el).text()).get(), ['$194.70', '$284.50', '+$89.80']);
  assert.deepEqual($('table tbody th[scope="row"]').map((_, el) => $(el).text()).get(), ['Jan 2025', 'Feb 2025', 'Mar 2025']);
});
