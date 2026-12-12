// Inputs are bundled fictional exports. Row numbers are one-based within each file's rows array.
function indexRows(rows) {
  const groups = new Map();
  rows.forEach((data, index) => {
    if (!groups.has(data.item)) groups.set(data.item, []);
    groups.get(data.item).push({ data, row: index + 1 });
  });
  return groups;
}

function validDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const stamp = new Date(date + 'T00:00:00Z');
  return Number.isFinite(stamp.getTime()) && stamp.toISOString().slice(0, 10) === date;
}

function classify(matches, start, cutoff) {
  if (!matches.length) return ['unresolved', 'Missing disposition', 'Broker and desk: reconcile the missing item before assigning responsibility.'];
  const signatures = new Set(matches.map(({ data }) => JSON.stringify([data.status, data.date, data.evidence])));
  if (signatures.size > 1) return ['unresolved', 'Conflicting dispositions', 'Desk export owner: identify the authoritative row and issue a revision.'];
  const { status, date, evidence } = matches[0].data;
  if (!['completed', 'declined'].includes(status)) return ['unresolved', 'Unrecognized outcome', 'Desk export owner: document the final outcome.'];
  if (!validDate(date) || date < start) return ['unresolved', 'Invalid outcome date', 'Desk export owner: supply a valid dated record.'];
  if (typeof evidence !== 'string' || !evidence.trim()) return ['unresolved', 'Missing record reference', 'Desk export owner: attach the dated disposition reference.'];
  if (status === 'declined') return ['missed', 'Documented decline', 'Broker reviewer: retain the decline record.'];
  if (date > cutoff) return ['missed', 'Completed after cutoff', 'Broker reviewer: retain the late completion date.'];
  return ['met', 'Completed by cutoff', 'Broker reviewer: retain the matched record.'];
}

export function reconcile(scope, dispositions) {
  const source = indexRows(scope.rows);
  const outcomes = indexRows(dispositions.rows);
  const scopeErrors = [];
  if (source.size !== scope.expectedUnique || !source.size) scopeErrors.push('Reconcile the expected unique item count to the scope file.');
  if (!validDate(scope.start) || !validDate(scope.cutoff) || scope.start > scope.cutoff || !Number.isFinite(scope.requiredPercent) || scope.requiredPercent <= 0 || scope.requiredPercent > 100) {
    scopeErrors.push('Correct the scope cutoff or required percentage.');
  }
  const rows = [];
  for (const [item, entries] of source) {
    const matches = outcomes.get(item) || [];
    let finding = classify(matches, scope.start, scope.cutoff);
    if (entries.length !== 1 || typeof item !== 'string' || !item.trim()) {
      scopeErrors.push('Scope owner: correct the duplicate or empty item key at scope rows ' + entries.map(e => e.row).join(', ') + '.');
      finding = ['unresolved', 'Invalid scope key', 'Scope owner: establish a unique in-scope item.'];
    }
    rows.push({item, sourceRows: entries.map(e => e.row), dispositions: matches, status: finding[0], issue: finding[1], action: finding[2]});
  }
  const orphans = [];
  for (const [item, entries] of outcomes) {
    if (!source.has(item)) orphans.push({item, rows: entries.map(e => e.row)});
  }
  const met = rows.filter(r => r.status === 'met').length;
  const open = rows.filter(r => r.status === 'unresolved').length;
  const required = Math.ceil(scope.expectedUnique * scope.requiredPercent / 100);
  const upper = met + open;
  let verdict = 'Resolve exceptions before judging the renewal criterion.';
  if (scopeErrors.length) verdict = 'Hold. The scope file does not establish the denominator or rule.';
  else if (met >= required) verdict = 'The documented work meets the renewal criterion.';
  else if (upper < required) verdict = 'Even the best case falls short of the renewal criterion.';
  return {rows, orphans, scopeErrors, met, open, upper, required, total: source.size, verdict};
}
