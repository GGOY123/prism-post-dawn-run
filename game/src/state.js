// Run state: deck, relics, potions, rewards, shop, rest and events.
import { makeRng, RUN, pick, randInt, shuffle } from './config.js';
import { starterDeck, makeCardInstance, rewardPool, CARD_BY_ID } from './cards.js';
import { generateMap } from './map-gen.js';

export const RELICS = [
  { id: 'dawn-bell', name: 'Dawn Bell', icon: '🔔', text: '+1 Energy on turn 1 of each battle.' },
  { id: 'paper-crane', name: 'Paper Crane', icon: '🕊️', text: 'Draw 1 extra card on turn 1.' },
  { id: 'brass-compass', name: 'Brass Compass', icon: '🧭', text: '+25% gold from battles.' },
  { id: 'sun-seed', name: 'Sun Seed', icon: '🌱', text: 'Heal 4 HP after each battle.' },
  { id: 'glass-prism', name: 'Glass Prism', icon: '🔺', text: 'Start each battle with 6 Block.' },
  { id: 'storm-kite', name: 'Storm Kite', icon: '🪁', text: 'Elites drop +40 gold.' },
  { id: 'ink-bottle', name: 'Ink Bottle', icon: '🫙', text: 'Every 6th card each battle draws 1.' },
  { id: 'warm-scarf', name: 'Warm Scarf', icon: '🧣', text: '+8 Max HP.' },
  { id: 'lucky-stamp', name: 'Lucky Stamp', icon: '✉️', text: 'Card rewards offer a 4th choice.' },
  { id: 'iron-umbrella', name: 'Iron Umbrella', icon: '☂️', text: 'Take 1 less damage from each attack.' },
  { id: 'ember-postage', name: 'Ember Postage', icon: '🔥', text: 'Attacks deal +1 damage.' },
  { id: 'moon-mirror', name: 'Moon Mirror', icon: '🪞', text: 'Rest sites also upgrade a card.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const POTIONS = [
  { id: 'sun-tonic', name: 'Sun Tonic', icon: '🧪', text: 'Heal 12 HP.' },
  { id: 'gale-flask', name: 'Gale Flask', icon: '🍃', text: 'Gain 2 Energy, draw 2.' },
  { id: 'star-bomb', name: 'Star Bomb', icon: '💥', text: 'Deal 14 damage to ALL enemies.' },
];

export function newRun(seed) {
  const rng = makeRng(seed);
  const maps = [0, 1, 2].map((a) => generateMap(rng, a));
  return {
    seed, rng, hp: RUN.startHp, maxHp: RUN.startHp, gold: RUN.startGold,
    deck: starterDeck(), relics: [], potions: ['sun-tonic'],
    act: 0, maps, map: maps[0], currentNodeId: null, row: 0,
    cardsPlayed: 0, biggestChain: 0, battlesWon: 0, bossesWon: 0,
    startedAt: Date.now(),
    over: false, won: false,
  };
}

// End-of-act interlude: heal, +6 max HP, gold, a relic, and the next map.
export function advanceAct(run) {
  if (run.act >= 2) return null;
  const heal = Math.floor(run.maxHp * 0.35);
  run.maxHp += 6;
  run.hp = Math.min(run.maxHp, run.hp + heal + 6);
  const gold = 60 + run.act * 40;
  run.gold += gold;
  const relic = rollRelic(run);
  grantRelic(run, relic);
  run.act += 1;
  run.map = run.maps[run.act];
  run.currentNodeId = null;
  run.row = 0;
  return { heal: heal + 6, gold, relic, act: run.act };
}

export function rollCardRewards(run, elite = false) {
  const count = run.relics.includes('lucky-stamp') ? 4 : 3;
  const choices = [];
  const seen = new Set();
  while (choices.length < count) {
    const roll = run.rng();
    const rarity = roll < (elite ? 0.22 : 0.10) ? 'rare' : roll < 0.45 ? 'uncommon' : 'common';
    const card = pick(run.rng, rewardPool(rarity));
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    choices.push(makeCardInstance(card.id));
  }
  return choices;
}

export function rollRelic(run) {
  const owned = new Set(run.relics);
  const pool = RELICS.filter((r) => !owned.has(r.id));
  return pool.length ? pick(run.rng, pool) : null;
}

export function grantRelic(run, relic) {
  if (!relic || run.relics.includes(relic.id)) return;
  run.relics.push(relic.id);
  if (relic.id === 'warm-scarf') { run.maxHp += 8; run.hp += 8; }
}

export function battleGold(run, combat) {
  let gold = randInt(run.rng, 14, 26) + combat.row * 3
    + (combat.act ?? run.act ?? 0) * 8 + (combat.elite ? 30 : 0);
  if (combat.weather.id === 'headwind') gold *= 2;
  if (run.relics.includes('brass-compass')) gold = Math.floor(gold * 1.25);
  if (combat.elite && run.relics.includes('storm-kite')) gold += 40;
  return gold;
}

export function makeShop(run) {
  const cards = rollCardRewards(run).concat(rollCardRewards(run)).slice(0, 5)
    .map((inst) => ({ inst, price: priceFor(CARD_BY_ID[inst.defId].rarity, run), sold: false }));
  const relics = [rollRelic(run), rollRelic(run)].filter(Boolean)
    .filter((r, i, a) => a.findIndex((x) => x.id === r.id) === i)
    .map((relic) => ({ relic, price: randInt(run.rng, 130, 180), sold: false }));
  return { cards, relics, potion: { potion: pick(run.rng, POTIONS), price: 45, sold: false }, removePrice: 60, removed: false };
}
function priceFor(rarity, run) {
  const base = { common: 45, uncommon: 75, rare: 130 }[rarity] || 50;
  return base + randInt(run.rng, -8, 12);
}

export const EVENTS = [
  {
    id: 'sky-well', title: 'The Sky Well', art: '◯',
    text: 'A well of condensed dawn-light hangs between two islands. It hums a major chord.',
    choices: [
      { label: 'Drink deep (+14 HP)', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 14); return 'Warm light fills you. +14 HP.'; } },
      { label: 'Bottle it (gain a potion)', apply: (run) => { run.potions.push(pick(run.rng, POTIONS).id); return 'You bottle the light for later.'; } },
    ],
  },
  {
    id: 'lost-post', title: 'Lost Post Sack', art: '✉',
    text: 'A courier sack from a run that never finished. Letters spill out, still warm.',
    choices: [
      { label: 'Deliver them (+70 gold)', apply: (run) => { run.gold += 70; return 'Grateful islanders tip you 70 gold.'; } },
      { label: 'Read one (gain a rare card)', apply: (run) => { const c = pick(run.rng, rewardPool('rare')); run.deck.push(makeCardInstance(c.id)); return `The letter teaches you ${c.name}.`; } },
    ],
  },
  {
    id: 'prism-shrine', title: 'Prism Shrine', art: '🔺',
    text: 'Six colored stones circle a plinth. Offerings of old cards glitter in the grass.',
    choices: [
      { label: 'Offer blood (-6 HP, gain relic)', apply: (run) => { run.hp = Math.max(1, run.hp - 6); const r = rollRelic(run); grantRelic(run, r); return r ? `The shrine grants ${r.name}.` : 'The shrine is silent.'; } },
      { label: 'Pray (upgrade a random card)', apply: (run) => { const c = pick(run.rng, run.deck.filter((x) => !x.upgraded)); if (c) c.upgraded = true; return c ? `${CARD_BY_ID[c.defId].name} shines brighter.` : 'Nothing happens.'; } },
    ],
  },
  {
    id: 'storm-market', title: 'Storm Market', art: '⚖',
    text: 'A crow in a waistcoat sells bottled weather. "No refunds," it caws.',
    choices: [
      { label: 'Buy a mystery (50 gold)', apply: (run) => { if (run.gold < 50) return 'The crow shakes its head. Not enough gold.'; run.gold -= 50; const c = pick(run.rng, rewardPool('uncommon')); run.deck.push(makeCardInstance(c.id)); return `Inside: ${c.name}!`; } },
      { label: 'Trade a card away (remove random)', apply: (run) => { if (run.deck.length > 5) run.deck.splice(Math.floor(run.rng() * run.deck.length), 1); run.gold += 35; return 'The crow pays 35 gold for your clutter.'; } },
    ],
  },
  {
    id: 'sleeping-roc', title: 'Sleeping Thunder Roc', art: '🦅',
    text: 'A roc the size of a house snores lightning. Its nest glitters with sky-gold.',
    choices: [
      { label: 'Sneak (+90 gold, -8 HP risk)', apply: (run) => { run.gold += 90; if (run.rng() < 0.5) { run.hp = Math.max(1, run.hp - 8); return 'It wakes! You escape with 90 gold and singed feathers.'; } return 'Clean getaway. +90 gold.'; } },
      { label: 'Leave it be (heal 8)', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 8); return 'You rest in its warm shadow. +8 HP.'; } },
    ],
  },
  {
    id: 'rainbow-bridge', title: 'The Rainbow Bridge', art: '🌈',
    text: 'A bridge of solid spectrum arcs to a tiny island with a single mailbox.',
    choices: [
      { label: 'Cross it (gain 2 cards)', apply: (run) => { for (let i = 0; i < 2; i++) run.deck.push(makeCardInstance(pick(run.rng, rewardPool('common')).id)); return 'The mailbox held two new techniques.'; } },
      { label: 'Photograph it (+40 gold, heal 6)', apply: (run) => { run.gold += 40; run.hp = Math.min(run.maxHp, run.hp + 6); return 'Islanders buy prints. +40 gold.'; } },
    ],
  },
];

export function shuffledDeckView(run) { return shuffle(run.rng, run.deck); }

// End-of-run score: progress first, then style (chains, relics, HP kept).
export function runScore(run) {
  return Math.min(run.act * 8 + run.row + (run.won ? 1 : 0), 24) * 100
    + run.battlesWon * 25 + run.biggestChain * 20
    + run.relics.length * 15 + Math.max(0, run.hp) + (run.won ? 500 : 0);
}
