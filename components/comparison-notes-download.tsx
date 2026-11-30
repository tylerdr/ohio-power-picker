'use client';

import { Button } from '@/components/ui/button';
import { renderComparisonNotes, type ComparisonInputs } from '@/lib/comparison-notes';
import { rateSnapshot } from '@/lib/rate-snapshot';

export default function ComparisonNotesDownload(inputs: ComparisonInputs) {
  function download() {
    const link = document.createElement('a');
    link.href = `data:text/markdown;charset=utf-8,${encodeURIComponent(renderComparisonNotes(inputs))}`;
    const territory = inputs.utility.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `${territory}-${inputs.supplier.id}-${inputs.estimatedKwh}kwh-${rateSnapshot.supplierOffersAsOf}.md`;
    link.click();
  }

  return (
    <Button type="button" variant="link" size="sm" aria-label={`Download comparison notes for ${inputs.supplier.name}`} onClick={download}>
      Download comparison notes
    </Button>
  );
}
