// Seeded randomness for EMBER COURT: one tiny generator, used everywhere the
// game needs chance, so a screenshot seed always stages the same table.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle that consumes `rand` and returns a new array. */
export function shuffle(deck, rand) {
  const out = deck.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Pick one of `items` with `rand`. */
export function pick(items, rand) {
  return items[Math.floor(rand() * items.length)];
}
