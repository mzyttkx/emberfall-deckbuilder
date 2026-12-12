// Seeded randomness: one stream per run, so a seed replays the same road.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function randInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
export function pick(rng, list) { return list[Math.floor(rng() * list.length)]; }
export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function weightedPick(rng, pairs) {
  const total = pairs.reduce((s, p) => s + p[1], 0);
  let roll = rng() * total;
  for (const [value, weight] of pairs) { roll -= weight; if (roll <= 0) return value; }
  return pairs[pairs.length - 1][0];
}
