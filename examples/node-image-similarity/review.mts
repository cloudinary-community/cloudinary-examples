// Keep only what the comparison needs from one batch of Cloudinary uploads.
function rows(results: unknown, uploads: boolean) {
  if (!Array.isArray(results) || results.length < 2 || results.length > 3000) {
    throw new Error('Use 2 to 3,000 completed uploads.');
  }
  const seen = new Set<string>();
  return results.map(row => {
    if (uploads && (row?.resource_type !== 'image' || row.type !== 'upload')) {
      throw new Error('Use completed image uploads.');
    }
    const id = row?.public_id;
    const hash = row?.phash;
    if (typeof id !== 'string' || !id.trim() || id.length > 255 || seen.has(id)) {
      throw new Error('Each upload needs a distinct public_id.');
    }
    if (typeof hash !== 'string' || !/^[a-f0-9]{16}$/i.test(hash)) {
      throw new Error('Each upload needs a 16-digit hexadecimal phash.');
    }
    seen.add(id);
    return { public_id: id, phash: hash };
  });
}

export function fingerprints(uploads: unknown) {
  return rows(uploads, true);
}

// Compare all pairs, but keep only the ten closest for manual review.
export function review(batch: unknown) {
  const images = rows(batch, false).map(row => ({
    id: row.public_id,
    hash: BigInt('0x' + row.phash)
  }));
  const limit = 10;
  const maxBits = 2;
  type Pair = { left: string; right: string; bits: number };
  const byDistance = Array.from({ length: maxBits + 1 }, (): Pair[] => []);
  let matches = 0;

  for (let i = 0; i < images.length; i++) {
    for (let j = i + 1; j < images.length; j++) {
      const left = images[i];
      const right = images[j];
      let difference = left.hash ^ right.hash;
      let bits = 0;
      // Clear one differing bit per step. Stop once this pair is out of range.
      while (difference && bits <= maxBits) {
        difference &= difference - 1n;
        bits++;
      }
      if (bits > maxBits) continue;
      matches++;
      if (byDistance[bits].length < limit) {
        byDistance[bits].push({ left: left.id, right: right.id, bits });
      }
    }
  }

  return { images: images.length, matches, closest: byDistance.flat().slice(0, limit) };
}
