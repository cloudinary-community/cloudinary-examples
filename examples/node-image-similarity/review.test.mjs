import assert from 'node:assert/strict';
import { test } from 'node:test';
import sample from './sample.json' with { type: 'json' };
import { fingerprints, review } from './review.mts';

test('project completed uploads and rank pairs by differing bits', () => {
  const batch = fingerprints(sample);
  assert.deepEqual(Object.keys(batch[0]), ['public_id', 'phash']);
  assert.deepEqual(review(batch), {
    images: 4,
    matches: 3,
    closest: [
      { left: 'shop/side', right: 'shop/side-copy', bits: 0 },
      { left: 'shop/side', right: 'shop/side-web', bits: 1 },
      { left: 'shop/side-web', right: 'shop/side-copy', bits: 1 }
    ]
  });
});

test('count high and low bits, including the threshold', () => {
  const rows = ['0000000000000000', '8000000000000001', '7000000000000000']
    .map((phash, i) => ({ public_id: String(i), phash }));
  assert.deepEqual(review(rows).closest, [{ left: '0', right: '1', bits: 2 }]);
});

test('count every pair while bounding the shortlist, even for late matches', () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({
    public_id: String(i), phash: i ? '0000000000000001' : '0000000000000000'
  }));
  const result = review(rows);
  assert.equal(result.matches, 21);
  assert.equal(result.closest.length, 10);
  assert.ok(result.closest.every(pair => pair.bits === 0));
});

test('reject partial uploads and ambiguous IDs before comparing', () => {
  const row = sample[0];
  assert.throws(() => fingerprints([row, { ...sample[1], resource_type: 'video' }]));
  assert.throws(() => fingerprints([row, { ...sample[1], type: 'private' }]));
  assert.throws(() => fingerprints([row, { ...sample[1], phash: undefined }]));
  for (const bad of [null, sample.slice(0, 1), [row, row], [row, null],
    [row, { public_id: 'missing' }], [row, { public_id: 'bad', phash: 'xyz' }]]) {
    assert.throws(() => review(bad));
  }
});
