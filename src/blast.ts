// Only this fixed NCBI search form is reachable through the report bridge.
export interface BlastRequest { program: 'blastn' | 'blastp'; sequence: string }

export function blastFields(value: unknown): [string, string][] {
  if (!value || typeof value !== 'object') throw new Error('Invalid BLAST request');
  const request = value as Record<string, unknown>;
  if (request.program !== 'blastn' && request.program !== 'blastp') throw new Error('Unsupported BLAST program');
  if (typeof request.sequence !== 'string' || !request.sequence.length || request.sequence.length > 200000) throw new Error('Invalid BLAST query length');
  const valid = request.program === 'blastn' ? /^[ACGTRYSWKMBDHVNU]+$/ : /^[A-Z*]+$/;
  if (!valid.test(request.sequence)) throw new Error('Invalid BLAST query alphabet');
  return [['PAGE_TYPE', 'BlastSearch'], ['PROGRAM', request.program], ['QUERY', request.sequence]];
}

export function openBlastForm(value: unknown, opener: Pick<Window, 'open'> = window): void {
  const fields = blastFields(value);
  const popup = opener.open('about:blank', '_blank');
  if (!popup) throw new Error('Allow a new tab for NCBI BLAST, then click again.');
  popup.opener = null;
  const document = popup.document;
  document.title = 'NCBI BLAST';
  const referrer = document.createElement('meta'); referrer.name = 'referrer'; referrer.content = 'no-referrer'; document.head.appendChild(referrer);
  const form = document.createElement('form'); form.method = 'POST'; form.action = 'https://blast.ncbi.nlm.nih.gov/Blast.cgi';
  for (const [name, value] of fields) { const input = document.createElement('input'); input.type = 'hidden'; input.name = name; input.value = value; form.appendChild(input); }
  document.body.appendChild(form); form.submit();
}
