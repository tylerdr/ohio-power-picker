import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { assessCase } from './evaluate.mjs';

function fictionalCase() {
  const scope = { territory: 'Fictional territory', customerClass: 'Fictional class' };
  const source = {
    ...scope, source: 'Fictional dated disclosure', checkedOn: '2026-11-30',
    effectiveFrom: '2026-10-01', effectiveTo: '2026-11-30',
  };
  return {
    scope,
    evidence: {
      reviewDate: '2026-11-30', periodStart: '2026-10-01', periodEnd: '2026-10-31',
      benchmark: { ...source }, offer: { ...source, eligibilityConfirmed: true, feesKnown: true, renewalKnown: true },
      reuseAuthorized: true, maintenanceOwner: 'Fictional content owner',
    },
    cohort: {
      inquiryStart: '2026-10-01', inquiryEnd: '2026-10-31', deliveryCutoff: '2026-11-15',
      inquirySource: 'Fictional inquiry register', deliverySource: 'Fictional delivery tally',
      attributedInquiries: 20, deliveredAnalyses: 5, unattributedInquiries: 8, sameCohortConfirmed: true,
    },
    seller: { laborMinutes: 300, loadedHourlyCost: 45, otherExpenses: 25 },
    buyer: { testCost: 301, contributionPerAdditionalAnalysis: 30 },
  };
}

test('inclusive dates, attributed cohort and independent dollar calculations', () => {
  const result = assessCase(fictionalCase());
  assert.ok(result.evidence.manualReady && result.evidence.currentReady && result.evidence.embedReady);
  assert.equal(result.cohort.ratePercent, 25);
  assert.deepEqual(result.seller, { laborCost: 225, totalCost: 250, margin: 250, withinHours: true, positiveMargin: true });
  assert.deepEqual(result.buyer, { additionalAnalysesNeeded: 11, headroom: 15, withinHeadroom: true, issues: [] });
});

test('period coverage, review-date freshness, and reuse are distinct', () => {
  const sample = fictionalCase();
  sample.evidence.offer.effectiveTo = '2026-10-31';
  sample.evidence.reuseAuthorized = false;
  let result = assessCase(sample).evidence;
  assert.equal(result.manualReady, true);
  assert.equal(result.currentReady, false);
  assert.match(result.embedIssues.join(' '), /expired.*reuse authorization/);

  sample.evidence.offer.effectiveTo = '2026-12-31';
  result = assessCase(sample).evidence;
  assert.ok(result.manualReady && result.currentReady);
  assert.equal(result.embedReady, false);
  sample.evidence.reuseAuthorized = true;
  sample.evidence.maintenanceOwner = null;
  assert.equal(assessCase(sample).evidence.embedReady, false);
  sample.evidence.offer.effectiveFrom = '2026-10-02';
  assert.equal(assessCase(sample).evidence.manualReady, false);
  assert.equal(assessCase(sample).evidence.currentReady, true);
});

test('missing, mismatched, future and impossible evidence require a correction', () => {
  const mutations = [
    ['benchmark', 'source', ' ', /source reference/],
    ['benchmark', 'checkedOn', '2026-12-01', /source check/],
    ['benchmark', 'effectiveFrom', null, /effective start/],
    ['offer', 'effectiveTo', '2026-11-31', /effective start/],
    ['offer', 'territory', 'Different territory', /territory/],
    ['offer', 'customerClass', 'Different class', /customer class/],
    ['offer', 'eligibilityConfirmed', 'true', /eligibility/],
    ['offer', 'feesKnown', false, /fee terms/],
    ['offer', 'renewalKnown', null, /renewal terms/],
  ];
  for (const [kind, key, value, reason] of mutations) {
    const sample = fictionalCase();
    sample.evidence[kind][key] = value;
    const result = assessCase(sample).evidence;
    assert.equal(result.manualReady, false, key);
    assert.equal(result.embedReady, false, key);
    assert.match(result.manualIssues.join(' '), reason);
  }
});

test('unreconciled dates, counts or sources withhold the baseline and headroom', () => {
  for (const [key, value] of [
    ['attributedInquiries', null], ['attributedInquiries', 0], ['deliveredAnalyses', 21],
    ['deliveredAnalyses', null], ['sameCohortConfirmed', false], ['inquirySource', ''],
    ['deliverySource', null], ['inquiryStart', '2026-10-02'], ['inquiryEnd', '2026-10-32'],
    ['deliveryCutoff', '2026-10-30'], ['deliveryCutoff', '2026-12-01'], ['unattributedInquiries', -1],
  ]) {
    const sample = fictionalCase();
    sample.cohort[key] = value;
    const { cohort, buyer } = assessCase(sample);
    assert.equal(cohort.available, false, key);
    assert.equal(cohort.ratePercent, null, key);
    assert.equal(buyer.headroom, null, key);
    assert.equal(buyer.withinHeadroom, null, key);
    assert.equal(buyer.additionalAnalysesNeeded, 11, key);
  }
  const sample = fictionalCase();
  sample.cohort.deliveredAnalyses = 0;
  assert.equal(assessCase(sample).cohort.ratePercent, 0);
});

test('seller time cap, positive contribution and unknown costs are independent', () => {
  const sample = fictionalCase();
  sample.seller = { laborMinutes: 480, loadedHourlyCost: 60, otherExpenses: 20 };
  assert.deepEqual(assessCase(sample).seller, { laborCost: 480, totalCost: 500, margin: 0, withinHours: true, positiveMargin: false });
  sample.seller.laborMinutes = 481;
  assert.equal(assessCase(sample).seller.withinHours, false);
  assert.equal(assessCase(sample).seller.margin, -1);
  sample.seller.otherExpenses = null;
  assert.equal(assessCase(sample).seller.positiveMargin, null);
  assert.equal(assessCase(sample).seller.margin, null);
});

test('unknown buyer economics stay open and the headroom ceiling uses additional deliveries', () => {
  const sample = fictionalCase();
  for (const missing of [null, 0, -1, '30']) {
    sample.buyer.contributionPerAdditionalAnalysis = missing;
    assert.equal(assessCase(sample).buyer.additionalAnalysesNeeded, null);
  }
  sample.buyer = { testCost: 450, contributionPerAdditionalAnalysis: 30 };
  assert.equal(assessCase(sample).buyer.withinHeadroom, true);
  sample.buyer.testCost = 450.01;
  const result = assessCase(sample).buyer;
  assert.equal(result.additionalAnalysesNeeded, 16);
  assert.equal(result.withinHeadroom, false);
});


test('published fictional memo matches the offline rehearsal, with seller costs kept separate', () => {
  const runner = fileURLToPath(new URL('./rehearse.mjs', import.meta.url));
  const sample = readFileSync(new URL('../../public/referral-decision-sample.md', import.meta.url), 'utf8');
  assert.equal(execFileSync(process.execPath, [runner], { encoding: 'utf8' }), sample);
  const costs = JSON.parse(execFileSync(process.execPath, [runner, '--cost'], { encoding: 'utf8' }));
  assert.equal(costs.proposedOneTimePrice, 500);
  assert.equal(costs.laborCost, 225);
  assert.equal(costs.totalCost, 250);
  assert.equal(costs.atEightHourCeiling.totalCost, 385);
});

test('the decision worksheet labels the source dates and limits from the published fictional case', () => {
  const worksheet = readFileSync(new URL('../../public/broker-price-intent.md', import.meta.url), 'utf8');
  const sample = JSON.parse(readFileSync(new URL('./case.json', import.meta.url), 'utf8'));
  const { evidence, cohort } = sample;
  const result = assessCase(sample);

  for (const record of [evidence.benchmark, evidence.offer]) {
    const id = record.source.split(' · ')[0];
    const rows = worksheet.split('\n').filter(line => line.startsWith(`| ${id} ·`));
    assert.equal(rows.length, 1, id);
    assert.ok(rows[0].includes(`| ${record.effectiveFrom} through ${record.effectiveTo} | ${record.checkedOn} |`), id);
  }
  assert.ok(worksheet.includes(`fictional decision date, **${evidence.reviewDate}**`));
  assert.ok(result.cohort.available);
  assert.ok(worksheet.includes(`${cohort.deliveredAnalyses} of ${cohort.attributedInquiries}`));
  assert.ok(worksheet.includes(`${result.cohort.ratePercent}%`));
  assert.ok(worksheet.includes(`${cohort.unattributedInquiries} additional inquiries have no confirmed referral source`));
  assert.equal(result.evidence.manualReady, false);
  assert.equal(result.evidence.currentReady, false);
  assert.match(worksheet, /full-October price and total cost unresolved/);
  assert.match(worksheet, /https:\/\/ohioelectricityrates\.com\/referral-decision-sample\.md/);
});
