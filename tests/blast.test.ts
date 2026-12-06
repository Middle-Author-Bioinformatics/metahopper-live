import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blastFields, openBlastForm } from '../src/blast.ts';

test('BLAST transfer allows only the fixed nucleotide/protein search forms', () => {
  assert.deepEqual(blastFields({ program: 'blastp', sequence: 'MKK*' }), [['PAGE_TYPE', 'BlastSearch'], ['PROGRAM', 'blastp'], ['QUERY', 'MKK*']]);
  assert.equal(blastFields({ program: 'blastn', sequence: 'ACGTRYN' })[2][1], 'ACGTRYN');
  for (const value of [null, {}, { program: 'blastx', sequence: 'ACGT' }, { program: 'blastn', sequence: 'EFP' }, { program: 'blastp', sequence: '<script>' }, { program: 'blastp', sequence: 'A'.repeat(200001) }]) assert.throws(() => blastFields(value));
});

test('POST preserves long queries, never submits a job, and disconnects the opener', () => {
  const elements: Record<string, unknown>[] = [];
  let submitted = false;
  const document = { title: '', head: {appendChild() {}}, body: {appendChild() {}}, createElement(tag: string) {
    const element = {tag, children: [] as unknown[], appendChild(child: unknown) { this.children.push(child); }, submit() { submitted = true; }};
    elements.push(element); return element;
  }};
  const popup = { opener: {}, document };
  const opener = {open(url: string, target: string) { assert.equal(url, 'about:blank'); assert.equal(target, '_blank'); return popup; }} as unknown as Pick<Window, 'open'>;
  openBlastForm({ program: 'blastn', sequence: 'ACGT'.repeat(10000) }, opener);
  assert.equal(popup.opener, null); assert(submitted);
  const form = elements.find(el => el.tag === 'form'); assert.equal(form?.action, 'https://blast.ncbi.nlm.nih.gov/Blast.cgi'); assert.equal(form?.method, 'POST');
  assert(!elements.some(el => el.name === 'CMD')); assert.equal(elements.find(el => el.name === 'QUERY')?.value, 'ACGT'.repeat(10000));
  assert.throws(() => openBlastForm({ program: 'blastp', sequence: 'MK' }, {open: () => null}), /Allow a new tab/);
});
