import { isRevision, renderReport } from '@/lib/broker-reconciliation/report';

export function GET(request: Request) {
  const values = new URL(request.url).searchParams.getAll('revision');
  const revision = values.length ? values[0] : 'initial';
  if (values.length > 1 || !isRevision(revision)) return Response.json({ error: 'Select the initial or corrected export.' }, { status: 400 });
  return new Response(renderReport(revision), { headers: {
    'Content-Type': 'text/markdown; charset=utf-8',
    'Content-Disposition': 'attachment; filename="fictional-desk-review-' + revision + '.md"',
    'X-Content-Type-Options': 'nosniff',
  } });
}
