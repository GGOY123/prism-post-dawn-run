// Prism Post: Dawn Run — boot, screen flow, action dispatch, game loop.
import { STAGE_W, STAGE_H, COLOR_HEX, pick, ACTS } from './config.js';
import { cardStats } from './cards.js';
import { encounterFor, bossEncounter } from './enemies.js';
import { startCombat, playCard, endTurn, canPlay } from './combat.js';
import {
  newRun, rollCardRewards, rollRelic, grantRelic, battleGold, makeShop,
  EVENTS, RELIC_BY_ID, POTIONS, advanceAct,
} from './state.js';
import {
  drawTitle, drawMap, drawCombat, drawReward, drawShop, drawRest,
  drawEvent, drawEnd, drawCardGridOverlay, drawHelp, drawFx,
} from './hud.js';
import { attachInput } from './input.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const G = {
  ctx, screen: 'title', run: null, combat: null, reward: null, shop: null,
  event: null, eventResult: null, selectedUid: null, hoverUid: null,
  buttons: [], handRects: [], enemyRects: [], floaters: [], particles: [],
  message: '', messageT: 0, shake: 0, hurtT: 0, time: 0, mouse: { x: 0, y: 0 },
  overlay: null, shot: null,
};

function say(message) { G.message = message; G.messageT = 2.6; }
function floater(x, y, text, color = '#ffffff', size = 30) {
  G.floaters.push({ x, y, text, color, size, life: 1.4 });
}
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    G.particles.push({
      x, y, vx: Math.cos(a) * (60 + Math.random() * 130),
      vy: Math.sin(a) * (60 + Math.random() * 130) - 40,
      r: 2.5 + Math.random() * 3.5, life: 0.9, color,
    });
  }
}
function enemyPos(enemy) {
  const rect = G.enemyRects.find((r) => r.enemy === enemy);
  return rect ? { x: rect.x + rect.w / 2, y: rect.y + 120 } : { x: 880, y: 320 };
}

// Turn combat-engine events into floating numbers, particles and sound.
function drainCombatEvents() {
  if (!G.combat) return;
  for (const ev of G.combat.events.splice(0)) {
    if (ev.kind === 'dmg') {
      const p = enemyPos(ev.target);
      floater(p.x, p.y - 90, ev.amount > 0 ? `-${ev.amount}` : 'BLOCKED', '#ffffff', ev.amount >= 14 ? 44 : 32);
      burst(p.x, p.y - 40, '#ffd9a0', 10);
      sfx.hit();
      if (ev.amount >= 14) G.shake = 9;
    } else if (ev.kind === 'hurt') {
      floater(215, 250, ev.amount > 0 ? `-${ev.amount}` : 'BLOCKED', '#ff8a7a', 34);
      if (ev.amount > 0) { G.hurtT = 0.5; G.shake = Math.max(G.shake, 6); sfx.hurt(); }
    } else if (ev.kind === 'block') {
      floater(215, 300, `BLK +${ev.amount}`, '#4db2ff', 26); sfx.block();
    } else if (ev.kind === 'heal' && ev.amount > 0) {
      floater(215, 300, `+${ev.amount} HP`, '#7be495', 26);
    } else if (ev.kind === 'chain') {
      floater(640, 420, `Chain x${ev.amount}!`, COLOR_HEX[ev.color], 28);
      sfx.card(ev.amount);
    } else if (ev.kind === 'burst') {
      floater(640, 330, '🌈 DAWN BURST!', '#f5b921', 46);
      burst(640, 360, '#f5b921', 42);
      sfx.burst(); G.shake = 10;
    } else if (ev.kind === 'text') {
      say(ev.text);
    } else if (ev.kind === 'eblock') {
      const p = enemyPos(ev.target);
      floater(p.x, p.y - 80, `BLK +${ev.amount}`, '#4db2ff', 24);
    }
  }
}

function startRun(seed) {
  G.run = newRun(seed);
  G.combat = null; G.reward = null; G.shop = null; G.event = null;
  G.selectedUid = null; G.overlay = null;
  G.screen = 'map';
  say('Choose your first island.');
}

function enterNode(node) {
  const run = G.run;
  run.currentNodeId = node.id;
  run.row = node.row;
  node.done = true;
  sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const enemies = node.type === 'boss' ? bossEncounter(run.rng, run.act)
      : encounterFor(run.rng, node.row, node.type === 'elite', run.act);
    G.combat = startCombat(run, enemies, {
      row: node.row, elite: node.type === 'elite', boss: node.type === 'boss', act: run.act,
    });
    if (run.relics.includes('glass-prism')) G.combat.playerBlock += 6;
    G.screen = 'combat';
    say(node.type === 'boss'
      ? (run.act < 2 ? `${ACTS[run.act].bossLabel} guards the road onward!`
        : 'The Long Night blocks the Dawn Gate!')
      : node.type === 'elite' ? 'An elite storm-beast!' : 'Storm-beasts ahead!');
  } else if (node.type === 'shop') {
    G.shop = makeShop(run);
    G.screen = 'shop';
  } else if (node.type === 'rest') {
    G.screen = 'rest';
  } else if (node.type === 'event') {
    G.event = pick(run.rng, EVENTS);
    G.eventResult = null;
    G.screen = 'event';
  } else if (node.type === 'treasure') {
    const relic = rollRelic(run);
    grantRelic(run, relic);
    const gold = 40 + node.row * 8;
    run.gold += gold;
    G.reward = { title: 'TREASURE!', gold, relic, cards: rollCardRewards(run) };
    G.screen = 'reward';
    sfx.coin();
  }
}

function afterCombat() {
  const { run, combat } = G;
  if (!combat.over) return;
  if (!combat.won) {
    run.over = true; run.won = false;
    G.screen = 'end';
    sfx.lose();
    return;
  }
  run.battlesWon += 1;
  if (run.relics.includes('sun-seed')) run.hp = Math.min(run.maxHp, run.hp + 4);
  if (combat.boss) {
    run.bossesWon += 1;
    if (run.act < 2) {
      const adv = advanceAct(run);
      G.reward = {
        title: `ACT ${adv.act} COMPLETE!`,
        gold: adv.gold,
        relic: adv.relic,
        cards: rollCardRewards(run, true),
        note: `Healed ${adv.heal} HP · +6 Max HP · Act ${adv.act + 1}: ${ACTS[run.act].name} ahead`,
      };
      G.combat = null;
      G.screen = 'reward';
      sfx.reward();
      return;
    }
    run.over = true; run.won = true;
    G.screen = 'end';
    sfx.win();
    return;
  }
  const gold = battleGold(run, combat);
  run.gold += gold;
  const relic = combat.elite ? rollRelic(run) : null;
  grantRelic(run, relic);
  G.reward = {
    title: combat.elite ? 'ELITE FELLED!' : 'VICTORY!',
    gold, relic, cards: rollCardRewards(run, combat.elite),
  };
  G.combat = null;
  G.screen = 'reward';
  sfx.reward();
}

function tryPlayCard(inst, target = null) {
  const { run, combat } = G;
  if (!combat || !canPlay(run, combat, inst)) {
    if (combat && cardStats(inst).type !== 'curse') say('Not enough energy!');
    return;
  }
  const stats = cardStats(inst);
  const alive = combat.enemies.filter((e) => e.hp > 0);
  const needsTarget = stats.type === 'attack' && !stats.aoe && alive.length > 1;
  if (needsTarget && !target) {
    G.selectedUid = inst.uid;
    return;
  }
  G.selectedUid = null;
  playCard(run, combat, inst, target || alive[0]);
  drainCombatEvents();
  afterCombat();
}

function usePotion(index) {
  const { run, combat } = G;
  const id = run.potions[index];
  if (!id) return;
  const potion = POTIONS.find((p) => p.id === id);
  if (G.screen !== 'combat' && id !== 'sun-tonic') { say('Save that for battle.'); return; }
  run.potions.splice(index, 1);
  if (id === 'sun-tonic') {
    run.hp = Math.min(run.maxHp, run.hp + 12);
    floater(215, 300, '+12 HP', '#7be495', 28);
  } else if (id === 'gale-flask' && combat) {
    combat.energy += 2;
    for (let i = 0; i < 2 && combat.drawPile.length; i++) combat.hand.push(combat.drawPile.pop());
    say('Gale Flask: +2 Energy, draw 2.');
  } else if (id === 'star-bomb' && combat) {
    for (const e of combat.enemies.filter((x) => x.hp > 0)) {
      e.hp -= 14; e.flash = 1;
      const p = enemyPos(e);
      floater(p.x, p.y - 90, '-14', '#f5b921', 36);
      burst(p.x, p.y - 40, '#f5b921', 18);
    }
    sfx.burst();
    if (combat.enemies.every((e) => e.hp <= 0)) { combat.over = true; combat.won = true; }
    afterCombat();
  }
  say(`${potion.icon} ${potion.name} used.`);
}

const ACTIONS = {
  start: () => startRun(Math.floor(Math.random() * 900000) + 1000),
  restart: () => startRun(Math.floor(Math.random() * 900000) + 1000),
  help: () => { G.overlay = G.overlay === 'help' ? null : 'help'; },
  mute: () => say(toggleMute() ? 'Sound off (M)' : 'Sound on (M)'),
  'overlay-close': () => { G.overlay = null; },
  'deck-view': () => { G.overlay = 'deck'; },
  'pile-draw': () => { G.overlay = 'draw'; },
  'pile-discard': () => { G.overlay = 'discard'; },
  'relic-info': (id) => say(`${RELIC_BY_ID[id].icon} ${RELIC_BY_ID[id].name}: ${RELIC_BY_ID[id].text}`),
  potion: (i) => usePotion(i),
  'map-node': (id) => enterNode(G.run.map.byId[id]),
  card: (inst) => tryPlayCard(inst),
  enemy: (enemy) => {
    if (G.selectedUid) {
      const inst = G.combat.hand.find((c) => c.uid === G.selectedUid);
      if (inst) tryPlayCard(inst, enemy);
    }
  },
  'end-turn': () => {
    if (G.screen !== 'combat') return;
    G.selectedUid = null;
    endTurn(G.run, G.combat);
    drainCombatEvents();
    sfx.turn();
    afterCombat();
  },
  'reward-card': (inst) => {
    G.run.deck.push(inst);
    say(`${cardStats(inst).name} added to your deck.`);
    sfx.coin();
    G.reward = null;
    G.screen = 'map';
  },
  'reward-skip': () => { G.reward = null; G.screen = 'map'; },
  'shop-card': (i) => {
    const entry = G.shop.cards[i];
    if (entry.sold || G.run.gold < entry.price) { say('Not enough gold.'); return; }
    G.run.gold -= entry.price;
    entry.sold = true;
    G.run.deck.push(entry.inst);
    sfx.coin();
  },
  'shop-relic': (i) => {
    const entry = G.shop.relics[i];
    if (entry.sold || G.run.gold < entry.price) { say('Not enough gold.'); return; }
    G.run.gold -= entry.price;
    entry.sold = true;
    grantRelic(G.run, entry.relic);
    say(`${entry.relic.icon} ${entry.relic.name} acquired!`);
    sfx.reward();
  },
  'shop-potion': () => {
    if (G.shop.potion.sold || G.run.gold < G.shop.potion.price) { say('Not enough gold.'); return; }
    if (G.run.potions.length >= 3) { say('Potion belt full (3).'); return; }
    G.run.gold -= G.shop.potion.price;
    G.shop.potion.sold = true;
    G.run.potions.push(G.shop.potion.potion.id);
    sfx.coin();
  },
  'shop-remove': () => {
    if (G.shop.removed) return;
    if (G.run.gold < G.shop.removePrice) { say('Not enough gold.'); return; }
    G.overlay = 'remove';
  },
  'remove-card': (inst) => {
    G.run.gold -= G.shop.removePrice;
    G.shop.removed = true;
    G.run.deck = G.run.deck.filter((c) => c.uid !== inst.uid);
    G.overlay = null;
    say(`${cardStats(inst).name} removed from your deck.`);
  },
  'shop-leave': () => { G.shop = null; G.screen = 'map'; },
  'rest-heal': () => {
    const heal = Math.floor(G.run.maxHp * 0.3);
    G.run.hp = Math.min(G.run.maxHp, G.run.hp + heal);
    if (G.run.relics.includes('moon-mirror')) {
      const c = G.run.deck.find((x) => !x.upgraded);
      if (c) c.upgraded = true;
    }
    say(`Rested. +${heal} HP.`);
    G.screen = 'map';
  },
  'rest-upgrade': () => { G.overlay = 'upgrade'; },
  'upgrade-card': (inst) => {
    inst.upgraded = true;
    G.overlay = null;
    say(`${cardStats(inst).name} upgraded!`);
    sfx.reward();
    G.screen = 'map';
  },
  'event-choice': (i) => {
    G.eventResult = G.event.choices[i].apply(G.run);
    if (G.run.hp <= 0) { G.run.hp = 1; }
    sfx.coin();
  },
  'event-continue': () => { G.event = null; G.eventResult = null; G.screen = 'map'; },
  'key-card': (i) => {
    if (G.screen === 'combat' && G.combat.hand[i]) tryPlayCard(G.combat.hand[i]);
  },
  'key-confirm': () => {
    if (G.screen === 'title') ACTIONS.start();
    else if (G.screen === 'combat') ACTIONS['end-turn']();
    else if (G.screen === 'end') ACTIONS.restart();
  },
  'key-cancel': () => { G.selectedUid = null; G.overlay = null; },
  'key-target': () => {
    if (G.screen !== 'combat') return;
    const alive = G.combat.enemies.filter((e) => e.hp > 0);
    if (alive.length) say(`Target: ${alive[0].name} — click a card, then the enemy.`);
  },
  background: () => { G.selectedUid = null; },
  pointer: () => unlockAudio(),
};

function dispatch(action, data) {
  if (G.overlay && !['overlay-close', 'remove-card', 'upgrade-card', 'help', 'key-cancel'].includes(action)) return;
  const handler = ACTIONS[action];
  if (handler) handler(data);
}
attachInput(canvas, G, dispatch);

function draw() {
  G.buttons = [];
  ctx.clearRect(0, 0, STAGE_W, STAGE_H);
  ctx.save();
  if (G.screen === 'title') drawTitle(G);
  else if (G.screen === 'map') drawMap(G);
  else if (G.screen === 'combat') drawCombat(G);
  else if (G.screen === 'reward') drawReward(G);
  else if (G.screen === 'shop') drawShop(G);
  else if (G.screen === 'rest') drawRest(G);
  else if (G.screen === 'event') drawEvent(G);
  else if (G.screen === 'end') drawEnd(G);
  ctx.restore();
  if (G.overlay === 'help') drawHelp(G);
  else if (G.overlay === 'deck') drawCardGridOverlay(G, `YOUR DECK (${G.run.deck.length} cards)`, G.run.deck, null);
  else if (G.overlay === 'draw') drawCardGridOverlay(G, 'DRAW PILE', G.combat.drawPile, null);
  else if (G.overlay === 'discard') drawCardGridOverlay(G, 'DISCARD PILE', G.combat.discard, null);
  else if (G.overlay === 'upgrade') drawCardGridOverlay(G, 'CHOOSE A CARD TO UPGRADE', G.run.deck.filter((c) => !c.upgraded), 'upgrade-card');
  else if (G.overlay === 'remove') drawCardGridOverlay(G, 'CHOOSE A CARD TO REMOVE', G.run.deck, 'remove-card');
  drawFx(G);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.shot) {
    G.time += dt;
    G.messageT = Math.max(0, G.messageT - dt);
    G.shake = Math.max(0, G.shake - dt * 26);
    G.hurtT = Math.max(0, G.hurtT - dt);
    for (const f of G.floaters) { f.y -= dt * 42; f.life -= dt; }
    G.floaters = G.floaters.filter((f) => f.life > 0);
    for (const p of G.particles) {
      p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
      p.vy = (p.vy || 0) + 190 * dt; p.life -= dt;
    }
    G.particles = G.particles.filter((p) => p.life > 0);
    if (G.combat) {
      for (const e of G.combat.enemies) {
        e.flash = Math.max(0, e.flash - dt * 3);
        e.lunge = Math.max(0, e.lunge - dt * 2.4);
      }
    }
  }
  draw();
  if (G.shot) document.documentElement.dataset.shotReady = 'true';
  requestAnimationFrame(loop);
}

// Boot: shot staging, seeded run, or title.
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed')) || 7;
if (params.get('shot')) {
  G.time = 2.4;
  stageShot(G, params.get('shot'), seedParam);
} else if (params.get('seed')) {
  startRun(seedParam);
}
requestAnimationFrame(loop);
