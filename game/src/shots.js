// Deterministic screenshot staging (?shot=cover|map|reward|boss&seed=7).
// Every scene is real game state — same deck, piles, intents and map the
// player would see — frozen at a readable moment.
import { makeCardInstance } from './cards.js';
import { makeEnemy, rollIntent } from './enemies.js';
import { startCombat } from './combat.js';
import { newRun, rollCardRewards, RELIC_BY_ID } from './state.js';
import { WEATHERS } from './config.js';

function stagedRun(seed) {
  const run = newRun(seed);
  run.act = 1; run.map = run.maps[1]; run.bossesWon = 1;
  run.hp = 61; run.maxHp = 84; run.gold = 168; run.row = 3;
  run.relics = ['dawn-bell', 'paper-crane', 'sun-seed', 'glass-prism'];
  run.potions = ['sun-tonic', 'star-bomb'];
  run.deck.push(
    makeCardInstance('spectrum-lance'), makeCardInstance('storm-lantern'),
    makeCardInstance('aurora-wall'), makeCardInstance('golden-hour'),
    makeCardInstance('twin-sparks', true), makeCardInstance('eclipse-mark'),
  );
  return run;
}

export function stageShot(G, name, seed) {
  const run = stagedRun(seed);
  G.run = run;
  G.shot = name;
  if (name === 'map') {
    // Walk a real path through rows 0-2 so the lit road is honest.
    let node = run.map.rows[0][1];
    for (let i = 0; i < 3; i++) {
      node.done = true;
      run.currentNodeId = node.id;
      node = run.map.byId[node.next[0]];
    }
    run.row = 3;
    G.screen = 'map';
    return;
  }
  if (name === 'reward') {
    run.row = 4;
    G.reward = {
      title: 'ACT 1 COMPLETE!',
      gold: 60,
      relic: RELIC_BY_ID['glass-prism'],
      note: 'Healed 33 HP · +6 Max HP · Act 2: Eclipse Road ahead',
      cards: [
        makeCardInstance('full-spectrum'),
        makeCardInstance('spectrum-lance'),
        makeCardInstance('rainbow-bridge'),
      ],
    };
    G.screen = 'reward';
    return;
  }
  if (name === 'boss') {
    run.act = 2; run.map = run.maps[2]; run.bossesWon = 2;
    run.hp = 38; run.maxHp = 90; run.row = 7;
    const boss = makeEnemy(run.rng, 'long-night', 7, false, 2);
    boss.hp = 68; boss.phase = 2; boss.status.strength = 3;
    boss.intent = { type: 'attack', amount: 18 };
    const crow = makeEnemy(run.rng, 'eclipse-crow', 7, false, 2);
    crow.intent = { type: 'curse', amount: 0 };
    const combat = startCombat(run, [boss, crow], { row: 7, boss: true, act: 2 });
    combat.enemies[0].intent = { type: 'attack', amount: 18 };
    combat.enemies[1].intent = { type: 'curse', amount: 0 };
    combat.hand = [
      makeCardInstance('prism-strike'), makeCardInstance('ember-arc'),
      makeCardInstance('sunbeam'), makeCardInstance('sprout-shield'),
      makeCardInstance('dawn-breaker'),
    ];
    combat.chain = { count: 4, nextIdx: 0 }; // next: red — Dawn Breaker finishes the burst
    combat.energy = 3;
    combat.playerBlock = 6;
    combat.weather = WEATHERS[0];
    combat.nextWeather = WEATHERS[3];
    combat.turn = 6;
    G.combat = combat;
    G.screen = 'combat';
    G.floaters = [{ x: 720, y: 238, text: 'THE NIGHT DEEPENS!', size: 30, color: '#ffd9a0', life: 2 }];
    return;
  }
  // cover: mid-combat, chain building, intents readable
  const roc = makeEnemy(run.rng, 'thunder-roc', 3, false, 1);
  roc.hp = 31; roc.intent = { type: 'attack', amount: 11 };
  const hound = makeEnemy(run.rng, 'rain-hound', 3, false, 1);
  hound.hp = 22; hound.block = 6; hound.intent = { type: 'defend', amount: 8 };
  hound.status.vuln = 2;
  const combat = startCombat(run, [roc, hound], { row: 3, act: 1 });
  combat.enemies[0].intent = { type: 'attack', amount: 11 };
  combat.enemies[1].intent = { type: 'defend', amount: 8 };
  combat.hand = [
    makeCardInstance('prism-strike'), makeCardInstance('twin-sparks', true),
    makeCardInstance('sprout-shield'), makeCardInstance('tide-mirror'),
    makeCardInstance('spectrum-lance'),
  ];
  combat.chain = { count: 2, nextIdx: 3 }; // next: green — Sprout Shield glows
  combat.energy = 2;
  combat.playerBlock = 8;
  combat.discard = run.deck.slice(0, 6);
  combat.weather = WEATHERS[0];
  combat.nextWeather = WEATHERS[1];
  combat.turn = 3;
  G.combat = combat;
  G.screen = 'combat';
  G.floaters = [
    { x: 720, y: 236, text: '-9', size: 40, color: '#ffffff', life: 2 },
    { x: 640, y: 288, text: 'Chain x2!', size: 26, color: '#f5b921', life: 2 },
  ];
  G.particles = Array.from({ length: 26 }, (_, i) => ({
    x: 640 + Math.cos(i * 2.4) * (60 + i * 7),
    y: 400 + Math.sin(i * 2.4) * (30 + i * 4),
    r: 3 + (i % 3), life: 1,
    color: ['#e63b2e', '#f07d1a', '#e9b10c', '#2fa84f', '#2470d8', '#7d3fd1'][i % 6],
  }));
}
export { rollIntent, rollCardRewards };
