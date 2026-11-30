import { readFileSync } from 'node:fs';
import { assessCase } from './evaluate.mjs';

// This is an offline editorial fixture. It accepts no customer files or network input.
const fixture = JSON.parse(readFileSync(new URL('./case.json', import.meta.url), 'utf8'));
const { scope, evidence, cohort, seller, buyer, sensitivity } = fixture;
const reviewed = assessCase(fixture);
const proposedFee = 500;
const usd = amount => amount.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2, minimumFractionDigits: 0 });

function buyerSensitivity(cost) {
  return assessCase({
    ...fixture,
    buyer: { testCost: cost, contributionPerAdditionalAnalysis: sensitivity.contributionPerAdditionalAnalysis },
  }).buyer;
}

function decisionMemo() {
  const testAlone = buyerSensitivity(buyer.testCost);
  const allIn = buyerSensitivity(buyer.testCost + proposedFee);
  // The memo contains an analyst's judgment about this particular case. Changing a
  // premise requires reviewing its interpretation before regenerating the handoff.
  if (!reviewed.cohort.available || reviewed.evidence.manualReady || reviewed.evidence.currentReady ||
      reviewed.evidence.embedReady || reviewed.buyer.additionalAnalysesNeeded !== null ||
      !testAlone.withinHeadroom || allIn.withinHeadroom !== false) {
    throw new Error('The rehearsal no longer supports the authored decision. Review the case before publishing.');
  }
  const { benchmark, offer } = evidence;
  return `# Should a broker add a supplier comparison to its referral page?

**Decision: keep the existing referral and measure a second cohort. Defer the paid page test and the rate embed.** The October tally supports a completion baseline. The available disclosure expires partway through October, and the broker has supplied no evidence of the value of an additional completed analysis.

Free fictional example of a proposed **${usd(proposedFee)} one-time assessment**. All B1, S1, C1 and C2 records, customer-class matches and costs below are simulated. This example contains no customer or contract records. No purchase, supplier selection or enrollment is available through it.

| Scope | Fictional engagement |
| --- | --- |
| Decision owner | ${scope.buyerRole} |
| Territory and audience | ${scope.territory}, ${scope.customerClass} households |
| One referral page | ${scope.page} |
| Inquiry period | ${cohort.inquiryStart} through ${cohort.inquiryEnd}, inclusive |
| Count analyses delivered by | ${cohort.deliveryCutoff} |
| Decision date | ${evidence.reviewDate} |

## What can the broker measure?

C1 counts ${cohort.attributedInquiries} unique, qualifying inquiries attributed to this page during October. C2 matches ${cohort.deliveredAnalyses} of those inquiries to an analysis delivered by the cutoff. The baseline is **${cohort.deliveredAnalyses} of ${cohort.attributedInquiries} = ${reviewed.cohort.ratePercent}%**. Exclude the ${cohort.unattributedInquiries} inquiries with unknown sources from both counts. The rate for those inquiries is unknown.

For the next cohort, retain the same source rule, inquiry window and delivery lag. Reconcile each counted delivery to a qualifying inquiry before calculating the rate. If the source or match cannot be established, report the baseline as unavailable. A second unchanged cohort refines the baseline. Before starting a page test, define a comparable group that keeps the existing page, use the same delivery cutoff for both groups and agree how to handle differences in traffic. A change in the overall count alone cannot establish the effect of the page.

## What can the broker publish?

| Evidence | Period and freshness check | Decision |
| --- | --- | --- |
| ${benchmark.source} | Reviewed ${benchmark.checkedOn}. Effective ${benchmark.effectiveFrom} through ${benchmark.effectiveTo}. Territory and class match. | Supports the fictional October benchmark period. It expired before the decision date. |
| ${offer.source} | Reviewed ${offer.checkedOn}. Effective ${offer.effectiveFrom} through ${offer.effectiveTo}. Territory and class match. Eligibility is unconfirmed. Fees and renewal terms are missing. | Fails the full-October comparison and the decision-date check. Leave price and total cost undetermined. |
| Permission and upkeep | The fixture contains no permission to republish supplier data automatically, and no accountable update owner. | Keep the automated rate embed on hold. |

The source date shows when someone reviewed a record. Its effective dates determine which period it covers. A newer review cannot extend an expired term. The existing Ohio Power Picker comparison notes can identify an archived row for follow-up. A real review still needs the applicable written disclosure, benchmark with effective dates, customer class, eligibility, all fees and renewal terms.

The U.S. Energy Information Administration derives its retail average from sales revenue and electricity sold. Such an average cannot establish a named supplier’s terms. This is the only external factual reference used here. No third-party price table or supplier disclosure is reproduced. [EIA methodology, accessed November 30, 2026](https://www.eia.gov/tools/faqs/faq.php?id=507&t=5) · [EIA reuse guidance](https://www.eia.gov/about/copyrights_reuse.php)

## Would the change pay for itself?

The fictional buyer is considering a **${usd(buyer.testCost)} incremental test**. Contribution per additional completed analysis is unknown. **Actual break-even is undetermined.** An analysis may be free to its recipient. A completed analysis alone establishes no revenue, commission or margin.

As a sensitivity check only, suppose each additional analysis contributed **${usd(sensitivity.contributionPerAdditionalAnalysis)} after its incremental fulfillment costs**. Hold volume at ${cohort.attributedInquiries} inquiries and assume ${cohort.deliveredAnalyses} would already receive an analysis. At most **${reviewed.buyer.headroom} additional completions** fit in a cohort that size.

| Cost still ahead of the buyer | Minimum additional completions | Interpretation |
| --- | ---: | --- |
| Test alone, ${usd(buyer.testCost)} | ${testAlone.additionalAnalysesNeeded} | Within the theoretical ceiling. The cohort gives no evidence this lift is achievable. |
| Test plus proposed assessment, ${usd(buyer.testCost + proposedFee)} | ${allIn.additionalAnalysesNeeded} | Exceeds the ceiling for one comparable cohort. Include the assessment only if its cost is still ahead. |

Divide prospective cost by contribution per additional analysis and round up. If the broker has already paid for an assessment, exclude that sunk cost from a later test decision. Neither sensitivity row estimates enrollment or electricity savings.

## Handoff and acceptance

- **Broker operations lead:** preserve attribution on the existing page, reconcile the next cohort and document the contribution per incremental completed analysis. Reopen funding only when a comparable test can measure a lift large enough to cover its remaining cost.
- **Content owner:** obtain dated benchmark and supplier records that cover the intended dates, including written eligibility, fees and renewal. Before any automated publication, confirm reuse permission, update responsibility and how stale terms will be withdrawn.
- **Acceptance check:** can the decision owner reproduce the ${reviewed.cohort.ratePercent}% baseline, explain both holds and identify the evidence that would change each decision? Record any factual correction and the memo revision before recording acceptance. **Real buyer acceptance: unobserved.**

[Return to the offline broker decision worksheet](https://ohioelectricityrates.com/broker-price-intent.md)
`;
}

if (process.argv[2] === '--cost') {
  const result = reviewed.seller;
  console.log(JSON.stringify({
    basis: 'Fictional seller cost sensitivity; actual time, expenses, capacity, settlement and acceptance are unverified.',
    proposedOneTimePrice: proposedFee, ...seller, ...result,
    atEightHourCeiling: assessCase({ ...fixture, seller: { ...seller, laborMinutes: 480 } }).seller,
  }, null, 2));
} else if (process.argv.length === 2) {
  process.stdout.write(decisionMemo());
} else {
  throw new Error('Run without arguments for the fictional memo or with --cost for the seller sensitivity.');
}
