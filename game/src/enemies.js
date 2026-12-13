// Storm-beast enemies: 12 kinds plus the three act bosses.
// Each kind has a readable intent pattern: the badge above the sprite
// always shows exactly what it will do next.
import { randInt, pick, ACTS } from './config.js';

// intent: {type:'attack'|'defend'|'buff'|'summon'|'curse'|'debuff', amount}
export const ENEMY_KINDS = {
  'gale-imp': { name: 'Gale Imp', sprite: 'imp', hp: [24, 30], color: '#7fd4c1', pattern: ['attack', 'attack', 'debuff'] },
  'rain-hound': { name: 'Rain Hound', sprite: 'hound', hp: [30, 38], color: '#5b8dd9', pattern: ['attack', 'attack', 'attack'] },
  'drizzle-sprite': { name: 'Drizzle Sprite', sprite: 'sprite', hp: [20, 26], color: '#a8d8ea', pattern: ['curse', 'attack', 'defend'] },
  'hail-golem': { name: 'Hail Golem', sprite: 'golem', hp: [48, 58], color: '#b8c9d9', pattern: ['defend', 'attack', 'attack'] },
  'static-eel': { name: 'Static Eel', sprite: 'eel', hp: [28, 36], color: '#f2d13d', pattern: ['attack', 'buff', 'attack'] },
  'fog-witch': { name: 'Fog Witch', sprite: 'witch', hp: [34, 42], color: '#9b8ec4', pattern: ['debuff', 'attack', 'curse'] },
  'thunder-roc': { name: 'Thunder Roc', sprite: 'roc', hp: [44, 54], color: '#e8a13d', pattern: ['attack', 'attack', 'buff'] },
  'mist-serpent': { name: 'Mist Serpent', sprite: 'serpent', hp: [38, 46], color: '#6bbf9e', pattern: ['attack', 'defend', 'attack'] },
  'frost-kite': { name: 'Frost Kite', sprite: 'kite', hp: [26, 34], color: '#cfe8f5', pattern: ['attack', 'debuff', 'attack'] },
  'monsoon-turtle': { name: 'Monsoon Turtle', sprite: 'turtle', hp: [56, 68], color: '#4e9e7a', pattern: ['defend', 'defend', 'attack'] },
  'aurora-jelly': { name: 'Aurora Jelly', sprite: 'jelly', hp: [32, 40], color: '#d98ec4', pattern: ['buff', 'attack', 'attack'] },
  'eclipse-crow': { name: 'Eclipse Crow', sprite: 'crow', hp: [30, 38], color: '#3a3f5c', pattern: ['attack', 'curse', 'attack'] },
  'gale-herald': { name: 'The Gale Herald', sprite: 'boss', hp: [52, 52], color: '#2e7d6b', pattern: ['attack', 'debuff', 'attack', 'buff'], boss: true },
  'eclipse-regent': { name: 'The Eclipse Regent', sprite: 'boss', hp: [62, 62], color: '#7d3fd1', pattern: ['attack', 'curse', 'attack', 'summon'], boss: true },
  'long-night': { name: 'The Long Night', sprite: 'boss', hp: [84, 84], color: '#23203a', pattern: ['attack', 'debuff', 'attack', 'summon'], boss: true },
};

const ROW_POOLS = [
  ['gale-imp', 'rain-hound', 'drizzle-sprite'],
  ['rain-hound', 'static-eel', 'frost-kite', 'gale-imp'],
  ['hail-golem', 'fog-witch', 'mist-serpent', 'static-eel'],
  ['thunder-roc', 'aurora-jelly', 'fog-witch', 'mist-serpent'],
  ['monsoon-turtle', 'thunder-roc', 'eclipse-crow', 'hail-golem'],
  ['eclipse-crow', 'aurora-jelly', 'thunder-roc', 'monsoon-turtle'],
  ['thunder-roc', 'eclipse-crow', 'monsoon-turtle', 'fog-witch'],
];

export function makeEnemy(rng, kindId, row, elite = false, act = 0) {
  const kind = ENEMY_KINDS[kindId];
  const scale = 0.85 + row * 0.09 + (elite ? 0.45 : 0) + act * 0.22;
  const maxHp = Math.round(randInt(rng, kind.hp[0], kind.hp[1]) * scale);
  return {
    kindId, name: elite ? `Elite ${kind.name}` : kind.name, sprite: kind.sprite,
    color: kind.color, hp: maxHp, maxHp, block: 0, elite, boss: !!kind.boss,
    status: { vuln: 0, weak: 0, strength: 0 },
    patternIdx: randInt(rng, 0, kind.pattern.length - 1),
    intent: null, phase: 1, lunge: 0, flash: 0,
  };
}

export function encounterFor(rng, row, elite = false, act = 0) {
  if (elite) {
    const pool = ROW_POOLS[Math.min(row + act * 2, ROW_POOLS.length - 1)];
    return [makeEnemy(rng, pick(rng, pool), row, true, act)];
  }
  const pool = ROW_POOLS[Math.min(row + act * 2, ROW_POOLS.length - 1)];
  const count = row === 0 && act === 0 ? 1 : (rng() < 0.42 + act * 0.08 ? 2 : 1);
  const foes = [];
  for (let i = 0; i < count; i++) foes.push(makeEnemy(rng, pick(rng, pool), row, false, act));
  return foes;
}

export function bossEncounter(rng, act = 2) {
  return [makeEnemy(rng, ACTS[act].bossKind, 7, false, act)];
}

// Decide (and store) the intent the badge will show for the coming enemy turn.
export function rollIntent(rng, enemy, row, act = 0) {
  const kind = ENEMY_KINDS[enemy.kindId];
  const type = kind.pattern[enemy.patternIdx % kind.pattern.length];
  enemy.patternIdx += 1;
  const base = 4 + row * 1.0 + (enemy.elite ? 3 : 0) + (kind.boss ? 6 : 0) + act * 2;
  let amount = 0;
  if (type === 'attack') amount = Math.round(base + randInt(rng, -1, 3) + enemy.status.strength);
  if (type === 'defend') amount = Math.round(6 + row * 1.2);
  if (type === 'buff') amount = 2;
  enemy.intent = { type, amount };
  return enemy.intent;
}

export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.type) {
    case 'attack': return `ATK ${intent.amount}`;
    case 'defend': return `BLK ${intent.amount}`;
    case 'buff': return '▲ STR';
    case 'summon': return 'SUMMON';
    case 'curse': return 'CURSE';
    case 'debuff': return '▼ WEAK';
    default: return '';
  }
}
