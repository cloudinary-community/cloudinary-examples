import { readFileSync, writeFileSync } from 'node:fs';
import { fingerprints, review } from './review.mts';

const batch = fingerprints(JSON.parse(readFileSync(0, 'utf8')));

if (process.argv[2] === 'save') {
  const bytes = Buffer.from(JSON.stringify(batch));
  if (bytes.length > 256 * 1024) throw new Error('Choose a smaller batch for the worker.');
  writeFileSync('batch.json', bytes, { flag: 'wx', mode: 0o600 });
  console.log('Saved batch.json for review.');
} else if (process.argv[2] === 'compare') {
  console.log(JSON.stringify(review(batch)));
} else {
  throw new Error('Choose compare or save.');
}
