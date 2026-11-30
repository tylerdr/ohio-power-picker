const priceCents = 50000;
const capMinutes = 8 * 60;

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function named(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function count(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function cents(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  const amount = Math.round(value * 100);
  return Number.isSafeInteger(amount) && Math.abs(value * 100 - amount) < 0.000001 ? amount : null;
}

function assessEvidence(scope, evidence) {
  const common = [];
  const historical = [];
  const current = [];
  const { reviewDate, periodStart, periodEnd } = evidence;
  const hasPeriod = isDate(periodStart) && isDate(periodEnd) && periodStart <= periodEnd;

  if (!isDate(reviewDate)) common.push('Supply a valid review date.');
  if (!hasPeriod) historical.push('Supply a valid assessment period with ordered dates.');
  if (hasPeriod && isDate(reviewDate) && periodEnd > reviewDate) {
    historical.push('The reporting period is still open on the review date.');
  }
  for (const [key, label] of [['benchmark', 'Benchmark'], ['offer', 'Supplier offer']]) {
    const record = evidence[key] ?? {};
    if (!named(record.source)) common.push(`${label}: source reference missing.`);
    if (!isDate(record.checkedOn) || (isDate(reviewDate) && record.checkedOn > reviewDate)) {
      common.push(`${label}: record a source check dated on or before the review.`);
    }
    if (!named(scope.territory) || record.territory !== scope.territory) {
      common.push(`${label}: territory is missing or does not match the scope.`);
    }
    if (!named(scope.customerClass) || record.customerClass !== scope.customerClass) {
      common.push(`${label}: customer class is missing or does not match the scope.`);
    }
    const { effectiveFrom, effectiveTo } = record;
    if (!isDate(effectiveFrom) || !isDate(effectiveTo) || effectiveTo < effectiveFrom) {
      common.push(`${label}: valid effective start and end dates are missing or out of order.`);
      continue;
    }
    if (hasPeriod && (effectiveFrom > periodStart || effectiveTo < periodEnd)) {
      historical.push(`${label}: effective dates do not cover the full assessment period.`);
    }
    if (isDate(reviewDate) && effectiveTo < reviewDate) {
      current.push(`${label}: terms expired before the review date.`);
    } else if (isDate(reviewDate) && effectiveFrom > reviewDate) {
      current.push(`${label}: terms take effect after the review date.`);
    }
  }
  if (evidence.offer?.eligibilityConfirmed !== true) common.push('Confirm offer eligibility for the scoped customer class and territory.');
  if (evidence.offer?.feesKnown !== true) common.push('Obtain complete fee terms.');
  if (evidence.offer?.renewalKnown !== true) common.push('Obtain renewal terms.');
  const manualIssues = [...common, ...historical];
  const currentIssues = [...common, ...current];
  const embedIssues = [...manualIssues, ...current];
  if (evidence.reuseAuthorized !== true) embedIssues.push('Written reuse authorization for an embedded comparison is missing.');
  if (!named(evidence.maintenanceOwner)) embedIssues.push('Identify who will update and withdraw outdated terms.');
  return {
    manualReady: !manualIssues.length, manualIssues,
    currentReady: !currentIssues.length, currentIssues,
    embedReady: !embedIssues.length, embedIssues,
  };
}

function assessCohort(cohort, evidence) {
  const { inquiryStart, inquiryEnd, deliveryCutoff, attributedInquiries, deliveredAnalyses } = cohort;
  const issues = [];
  if (!isDate(inquiryStart) || !isDate(inquiryEnd) || inquiryStart > inquiryEnd ||
      inquiryStart !== evidence.periodStart || inquiryEnd !== evidence.periodEnd) {
    issues.push('Reconcile the inquiry dates with the fixed assessment period.');
  }
  if (!isDate(deliveryCutoff) || !isDate(inquiryEnd) || !isDate(evidence.reviewDate) ||
      deliveryCutoff < inquiryEnd || deliveryCutoff > evidence.reviewDate) {
    issues.push('Use a delivery cutoff on or after the inquiry period and on or before the review date.');
  }
  if (!named(cohort.inquirySource)) issues.push('Identify the source for qualifying attributed inquiries.');
  if (!named(cohort.deliverySource)) issues.push('Identify the source for delivered analyses.');
  if (cohort.sameCohortConfirmed !== true) issues.push('Confirm unique attributed inquiries and delivery to those same inquiries by the cutoff.');
  if (!count(attributedInquiries) || attributedInquiries === 0) issues.push('A known, positive count of qualifying attributed inquiries is required.');
  if (!count(deliveredAnalyses)) issues.push('A known count of delivered analyses is required.');
  if (count(attributedInquiries) && count(deliveredAnalyses) && deliveredAnalyses > attributedInquiries) {
    issues.push('Delivered analyses exceed the attributed inquiry cohort.');
  }
  if (cohort.unattributedInquiries != null && !count(cohort.unattributedInquiries)) {
    issues.push('Reconcile the excluded unattributed inquiry count.');
  }
  const available = !issues.length;
  return { available, ratePercent: available ? deliveredAnalyses / attributedInquiries * 100 : null, issues };
}

function assessSeller({ laborMinutes, loadedHourlyCost, otherExpenses }) {
  const hourlyCents = cents(loadedHourlyCost);
  const expensesCents = cents(otherExpenses);
  const laborCents = count(laborMinutes) && hourlyCents !== null ? Math.round(laborMinutes * hourlyCents / 60) : null;
  const totalCents = laborCents !== null && expensesCents !== null ? laborCents + expensesCents : null;
  return {
    laborCost: laborCents === null ? null : laborCents / 100,
    totalCost: totalCents === null ? null : totalCents / 100,
    margin: totalCents === null ? null : (priceCents - totalCents) / 100,
    withinHours: count(laborMinutes) ? laborMinutes <= capMinutes : null,
    positiveMargin: totalCents === null ? null : totalCents < priceCents,
  };
}

function assessBuyer({ testCost, contributionPerAdditionalAnalysis }, cohort, baseline) {
  const testCents = cents(testCost);
  const contributionCents = cents(contributionPerAdditionalAnalysis);
  const issues = [];
  if (testCents === null) issues.push('Obtain the prospective buyer test cost.');
  if (contributionCents === null || contributionCents === 0) {
    issues.push('Obtain a positive buyer-stated incremental contribution per additional delivered analysis.');
  }
  const additionalAnalysesNeeded = issues.length ? null : Math.ceil(testCents / contributionCents);
  // Ceiling applies only to a repeat cohort of the same size with the same baseline.
  const headroom = baseline.available ? cohort.attributedInquiries - cohort.deliveredAnalyses : null;
  if (headroom === null) issues.push('A reconciled baseline is required to estimate same-cohort headroom.');
  const withinHeadroom = additionalAnalysesNeeded === null || headroom === null ? null : additionalAnalysesNeeded <= headroom;
  if (withinHeadroom === false) issues.push('Break-even requires more additional analyses than the repeat cohort could deliver.');
  return { additionalAnalysesNeeded, headroom, withinHeadroom, issues };
}

export function assessCase({ scope = {}, evidence = {}, cohort = {}, seller = {}, buyer = {} }) {
  const baseline = assessCohort(cohort, evidence);
  return {
    evidence: assessEvidence(scope, evidence),
    cohort: baseline,
    seller: assessSeller(seller),
    buyer: assessBuyer(buyer, cohort, baseline),
  };
}
