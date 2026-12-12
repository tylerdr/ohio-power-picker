export type Scope = {start: string; cutoff: string; expectedUnique: number; requiredPercent: number; rows: {item: string}[]};
export type Outcome = {item: string; status: string; date: string; evidence: string};
export function reconcile(scope: Scope, dispositions: {rows: Outcome[]}): {
  rows: {item: string; sourceRows: number[]; dispositions: {row: number; data: Outcome}[]; status: string; issue: string; action: string}[];
  orphans: {item: string; rows: number[]}[]; scopeErrors: string[]; met: number; open: number; upper: number; required: number; total: number; verdict: string;
};
