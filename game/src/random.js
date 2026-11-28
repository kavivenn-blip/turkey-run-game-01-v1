// Seeded random numbers, so a screenshot can be taken again exactly.
// mulberry32: small, deterministic, and good enough for spawning patterns.
export function makeRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one entry from a weighted list: [[weight, value], ...].
export function weightedPick(random, entries) {
  let total = 0;
  for (const [weight] of entries) total += weight;
  let roll = random() * total;
  for (const [weight, value] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][1];
}

// A number in [min, max).
export function range(random, min, max) {
  return min + random() * (max - min);
}
