// Prism Post: Dawn Run — shared constants, spectrum palette, seeded RNG.
export const STAGE_W = 1280;
export const STAGE_H = 720;

export const SPECTRUM = ['red', 'orange', 'gold', 'green', 'blue', 'violet'];
export const COLOR_HEX = {
  red: '#e63b2e', orange: '#f07d1a', gold: '#e9b10c', green: '#2fa84f',
  blue: '#2470d8', violet: '#7d3fd1', colorless: '#8a8f98',
};
export const COLOR_DARK = {
  red: '#8f1d14', orange: '#9a4a08', gold: '#8a6503', green: '#175c2c',
  blue: '#123f7d', violet: '#471d7d', colorless: '#4c5058',
};

export const PALETTE = {
  skyTop: '#2b4a8f', skyMid: '#e88ca0', skyLow: '#ffd9a0', sun: '#fff3c4',
  island: '#2e7d6b', islandDark: '#1c5245', rock: '#6b5a4e', cloud: '#ffffff',
  ink: '#23203a', paper: '#fff8ec', panel: 'rgba(35,32,58,0.88)',
  panelLight: 'rgba(255,248,236,0.94)', gold: '#f5b921', hp: '#e63b2e',
  block: '#4db2ff', energy: '#ffb400', good: '#2fa84f', bad: '#e63b2e',
};

export const RUN = {
  startHp: 78, startGold: 60, energyPerTurn: 3, handSize: 5, mapRows: 8,
};

// Three-act run: each act is an 8-island map capped by its own boss.
export const ACTS = [
  { name: 'First Light', bossKind: 'gale-herald', bossLabel: 'Gale Herald' },
  { name: 'Eclipse Road', bossKind: 'eclipse-regent', bossLabel: 'Eclipse Regent' },
  { name: 'Dawn Gate', bossKind: 'long-night', bossLabel: 'The Long Night' },
];

export const WEATHERS = [
  { id: 'sunbreak', name: 'Sunbreak', icon: '🌞', text: '+1 energy this turn' },
  { id: 'tailwind', name: 'Tailwind', icon: '💨', text: 'First card costs 1 less' },
  { id: 'rain', name: 'Soft Rain', icon: '🌧️', text: 'Your block is +50%' },
  { id: 'headwind', name: 'Headwind', icon: '🚩', text: 'Enemies +2 attack, gold x2' },
  { id: 'still', name: 'Still Air', icon: '🍃', text: 'Draw +1 card' },
];

// Deterministic RNG so a seed always deals the same run (shots + sim rely on it).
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
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
export function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
