// Screens and HUD: title, map, combat, reward, shop, rest, event, end.
// Draws everything and registers clickable regions into G.buttons.
import { STAGE_W, STAGE_H, PALETTE, COLOR_HEX, SPECTRUM, ACTS } from './config.js';
import { cardStats } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_META, reachableNodes } from './map-gen.js';
import { RELIC_BY_ID, POTIONS, runScore } from './state.js';
import { effectiveCost, canPlay, chainNextColor, incomingDamage } from './combat.js';
import {
  drawSky, drawCourier, drawEnemySprite, drawCard, drawButton, drawPanel,
  roundRect, text, wrapText,
} from './render.js';

function btn(G, x, y, w, h, label, action, data = null, opts = {}) {
  drawButton(G.ctx, x, y, w, h, label, opts);
  G.buttons.push({ x, y, w, h, action, data });
}
function region(G, x, y, w, h, action, data = null) {
  G.buttons.push({ x, y, w, h, action, data });
}
function labelPill(ctx, label, x, y, size, color = '#ffffff') {
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(label).width + 22;
  roundRect(ctx, x - w / 2, y - size * 0.72, w, size * 1.44, size * 0.72);
  ctx.fillStyle = 'rgba(35,32,58,0.82)'; ctx.fill();
  text(ctx, label, x, y, size, color);
}

export function drawTopBar(G) {
  const { ctx, run } = G;
  drawPanel(ctx, 14, 10, STAGE_W - 28, 52);
  text(ctx, `♥ ${run.hp}/${run.maxHp}`, 92, 37, 24, '#ff8a7a', 'left');
  // HP bar
  roundRect(ctx, 196, 26, 150, 20, 10); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  roundRect(ctx, 196, 26, 150 * Math.max(0, run.hp / run.maxHp), 20, 10);
  ctx.fillStyle = PALETTE.hp; ctx.fill();
  text(ctx, `🪙 ${run.gold}`, 392, 37, 23, PALETTE.gold, 'left');
  // Act progress pips, just left of the act label.
  for (let i = 0; i < 3; i++) {
    const x = 470 + i * 12;
    ctx.beginPath(); ctx.arc(x, 37, 4.5, 0, Math.PI * 2);
    if (i <= run.act) { ctx.fillStyle = PALETTE.gold; ctx.fill(); }
    else { ctx.strokeStyle = 'rgba(255,248,236,0.45)'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  text(ctx, `Act ${run.act + 1}/3 · ${ACTS[run.act].name}`, 500, 37, 20, '#fff8ec', 'left');
  text(ctx, `Seed ${run.seed}`, 748, 37, 15, 'rgba(255,248,236,0.65)', 'left');
  // Relics
  run.relics.forEach((id, i) => {
    const x = 820 + i * 38;
    ctx.fillStyle = 'rgba(255,248,236,0.14)';
    ctx.beginPath(); ctx.arc(x, 36, 17, 0, Math.PI * 2); ctx.fill();
    text(ctx, RELIC_BY_ID[id].icon, x, 37, 19, '#fff');
    region(G, x - 17, 19, 34, 34, 'relic-info', id);
  });
  // Potions
  run.potions.forEach((id, i) => {
    const x = 1052 + i * 42;
    const potion = POTIONS.find((p) => p.id === id);
    ctx.fillStyle = 'rgba(125,63,209,0.5)';
    ctx.beginPath(); ctx.arc(x, 36, 18, 0, Math.PI * 2); ctx.fill();
    text(ctx, potion.icon, x, 37, 19, '#fff');
    region(G, x - 18, 18, 36, 36, 'potion', i);
  });
  btn(G, 1186, 18, 36, 36, '🃏', 'deck-view', null, { size: 18, color: '#fff8ec' });
  btn(G, 1228, 18, 36, 36, '?', 'help', null, { size: 19, color: '#fff8ec' });
}

export function drawTitle(G) {
  const { ctx } = G;
  drawSky(ctx, G.time);
  drawCourier(ctx, 300, 400, G.time);
  drawEnemySprite(ctx, { sprite: 'roc', color: '#e8a13d', lunge: 0, flash: 0 }, 980, 380, G.time, 1.05);
  text(ctx, 'PRISM POST', 640, 150, 92, '#ffffff');
  text(ctx, '— DAWN RUN —', 640, 218, 40, PALETTE.gold);
  wrapText(ctx, 'Cross the shattered sky, build your deck in rainbow order, and relight the Dawn Gate before the Long Night eats the morning.',
    640, 272, 760, 21, '#fff8ec', 28);
  text(ctx, 'A 3-act run · 24 islands · 3 bosses', 640, 326, 18, '#ffe9a8');
  btn(G, 490, 356, 300, 64, '▶  START THE RUN', 'start', null, { size: 26 });
  drawPanel(ctx, 340, 448, 600, 196, true);
  text(ctx, 'HOW TO PLAY', 640, 478, 22, PALETTE.ink);
  wrapText(ctx, 'Play cards in rainbow order (red→orange→gold→green→blue→violet) to build your SPECTRUM CHAIN: chained cards hit harder, chain 3 refunds energy, chain 5 fires a DAWN BURST. Watch enemy intents, read the weather forecast, choose your road on the map.',
    640, 512, 540, 17, PALETTE.ink, 23);
  text(ctx, 'Mouse: click card, click enemy · Keys 1-5 play · Enter ends turn · H help · M mute',
    640, 612, 16, '#5a5470', 'center', '600');
}

export function drawMap(G) {
  const { ctx, run } = G;
  drawSky(ctx, G.time);
  drawTopBar(G);
  labelPill(ctx, `ACT ${run.act + 1}/3 — ${ACTS[run.act].name.toUpperCase()} · ROAD TO ${ACTS[run.act].bossLabel.toUpperCase()}`, 640, 80, 25);
  const reachable = new Set(reachableNodes(run.map, run.currentNodeId).map((n) => n.id));
  // Edges
  for (const node of Object.values(run.map.byId)) {
    for (const nextId of node.next) {
      const target = run.map.byId[nextId];
      const active = node.id === run.currentNodeId && reachable.has(nextId);
      ctx.strokeStyle = active ? PALETTE.gold : 'rgba(255,248,236,0.45)';
      ctx.lineWidth = active ? 5 : 3;
      ctx.setLineDash(active ? [] : [7, 7]);
      ctx.beginPath();
      ctx.moveTo(node.x, 618 - node.row * 66);
      ctx.quadraticCurveTo((node.x + target.x) / 2, 618 - (node.row + target.row) * 33, target.x, 618 - target.row * 66);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of Object.values(run.map.byId)) {
    const meta = NODE_META[node.type];
    const y = 618 - node.row * 66;
    const isReachable = reachable.has(node.id);
    const isCurrent = node.id === run.currentNodeId;
    const r = node.type === 'boss' ? 38 : 26;
    if (isReachable) {
      ctx.fillStyle = 'rgba(245,185,33,0.35)';
      ctx.beginPath(); ctx.arc(node.x, y, r + 12 + Math.sin(G.time * 4) * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = node.done ? 'rgba(120,116,140,0.85)' : meta.color;
    ctx.beginPath(); ctx.arc(node.x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffffff' : 'rgba(255,248,236,0.8)';
    ctx.lineWidth = isCurrent ? 5 : 3;
    ctx.stroke();
    text(ctx, meta.icon, node.x, y + 1, node.type === 'boss' ? 36 : 27, '#ffffff');
    labelPill(ctx, node.label || meta.label, node.x, node.type === 'boss' ? y - r - 12 : y + r + 14, 13);
    if (isReachable) region(G, node.x - r, y - r, r * 2, r * 2, 'map-node', node.id);
  }
  text(ctx, run.currentNodeId === null
    ? `Pick a starting island (bottom row) · Act ${run.act + 1} of 3.`
    : run.act < 2
      ? `Beat the boss to open Act ${run.act + 2} of 3.`
      : 'The Long Night blocks the Dawn Gate. The last road is open.',
  640, 692, 19, '#4a2a52');
}

function drawIntentBadge(G, enemy, x, y) {
  const { ctx } = G;
  const label = intentLabel(enemy.intent);
  const danger = enemy.intent?.type === 'attack';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 34;
  drawPanel(ctx, x - w / 2, y - 24, w, 46);
  ctx.strokeStyle = danger ? PALETTE.bad : PALETTE.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, x - w / 2, y - 24, w, 46, 14); ctx.stroke();
  text(ctx, label, x, y, 25, danger ? '#ff8a7a' : PALETTE.gold);
}

function drawHpBar(G, x, y, w, hp, maxHp, block, name) {
  const { ctx } = G;
  ctx.font = 'bold 20px system-ui, sans-serif';
  const nameW = ctx.measureText(name).width + 28;
  roundRect(ctx, x - nameW / 2, y - 32, nameW, 30, 15);
  ctx.fillStyle = 'rgba(35,32,58,0.94)'; ctx.fill();
  text(ctx, name, x, y - 16, 20, '#ffffff');
  roundRect(ctx, x - w / 2, y, w, 22, 11);
  ctx.fillStyle = 'rgba(35,32,58,0.75)'; ctx.fill();
  roundRect(ctx, x - w / 2, y, w * Math.max(0, hp / maxHp), 22, 11);
  ctx.fillStyle = PALETTE.hp; ctx.fill();
  text(ctx, `${Math.max(0, hp)}/${maxHp}`, x, y + 12, 16, '#ffffff');
  if (block > 0) {
    ctx.fillStyle = PALETTE.block;
    ctx.beginPath(); ctx.arc(x + w / 2 + 24, y + 11, 20, 0, Math.PI * 2); ctx.fill();
    text(ctx, `BLK ${block}`, x + w / 2 + 24, y + 12, 13, '#123f7d');
  }
}

export function drawCombat(G) {
  const { ctx, run, combat } = G;
  drawSky(ctx, G.time, combat.boss ? 1 : 0);
  drawPanel(ctx, 14, 142, 252, 34);
  text(ctx, `🌈 PRISM POST · ACT ${run.act + 1}/3`, 140, 160, 15, PALETTE.gold);
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  drawTopBar(G);
  // Weather banner
  drawPanel(ctx, 440, 70, 400, 54);
  text(ctx, `${combat.weather.icon} ${combat.weather.name} — ${combat.weather.text}`, 640, 90, 19, PALETTE.gold);
  text(ctx, `Next: ${combat.nextWeather.icon} ${combat.nextWeather.name} · Turn ${combat.turn}`, 640, 112, 15, 'rgba(255,248,236,0.75)', 'center', '600');

  // Courier
  drawCourier(ctx, 215, 350, G.time, G.hurtT > 0 ? 1 : 0);
  drawHpBar(G, 215, 478, 190, run.hp, run.maxHp, combat.playerBlock, 'Light Courier');
  const pStatus = [];
  if (combat.status.strength) pStatus.push(`▲STR ${combat.status.strength}`);
  if (combat.status.weak) pStatus.push(`▼Weak ${combat.status.weak}`);
  if (combat.powers.length) pStatus.push(`Powers: ${combat.powers.join(', ')}`);
  if (pStatus.length) text(ctx, pStatus.join(' · '), 215, 522, 16, '#fff8ec');

  // Enemies
  const alive = combat.enemies;
  const slots = alive.length === 1 ? [880] : alive.length === 2 ? [720, 1030] : [620, 880, 1130];
  G.enemyRects = [];
  alive.forEach((enemy, i) => {
    const x = slots[i] || 880;
    const y = enemy.kindId === 'long-night' ? 355 : 360;
    const scale = enemy.kindId === 'long-night' ? 1.3 : alive.length === 3 ? 0.88 : 1.02;
    if (enemy.hp > 0) {
      drawEnemySprite(ctx, enemy, x, y, G.time + i * 2, scale);
      drawIntentBadge(G, enemy, x, y - 150 * scale);
      drawHpBar(G, x, y + 128, 190, enemy.hp, enemy.maxHp, enemy.block, enemy.name);
      const st = [];
      if (enemy.status.vuln) st.push(`Vuln ${enemy.status.vuln}`);
      if (enemy.status.weak) st.push(`Weak ${enemy.status.weak}`);
      if (enemy.status.strength) st.push(`▲STR ${enemy.status.strength}`);
      if (st.length) text(ctx, st.join(' · '), x, y + 168, 15, '#ffe9c4');
      G.enemyRects.push({ x: x - 105, y: y - 140, w: 210, h: 270, enemy });
      region(G, x - 105, y - 140, 210, 270, 'enemy', enemy);
    }
  });

  // Spectrum chain tracker (top-left, clear of enemies and hand)
  const nextColor = chainNextColor(combat);
  drawPanel(ctx, 14, 70, 336, 66);
  text(ctx, combat.chain.count > 0
    ? `SPECTRUM CHAIN x${combat.chain.count} · next ${nextColor.toUpperCase()}`
    : `SPECTRUM CHAIN · start ${nextColor.toUpperCase()}`, 182, 88, 16, PALETTE.gold);
  SPECTRUM.forEach((color, i) => {
    const x = 52 + i * 52; const y = 114;
    const lit = i < combat.chain.count;
    ctx.fillStyle = lit || color === nextColor ? COLOR_HEX[color] : 'rgba(255,248,236,0.22)';
    ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
    if (color === nextColor) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3 + Math.sin(G.time * 6) * 1.2;
      ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.stroke();
    }
    text(ctx, color[0].toUpperCase(), x, y + 1, 14, '#ffffff');
  });

  // Energy orbs
  for (let i = 0; i < Math.max(combat.maxEnergy, combat.energy); i++) {
    const x = 58 + i * 52; const y = 566;
    ctx.fillStyle = i < combat.energy ? PALETTE.energy : 'rgba(35,32,58,0.45)';
    ctx.beginPath(); ctx.arc(x, y, 23, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6503'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '⚡', x, y + 1, 21, i < combat.energy ? '#8a6503' : 'rgba(255,248,236,0.5)');
  }
  text(ctx, `ENERGY ${combat.energy}/${combat.maxEnergy}`, 110, 606, 16, '#ffffff');

  // Piles
  drawPile(G, 36, 632, combat.drawPile.length, 'DECK', '#2470d8', 'pile-draw');
  drawPile(G, 1140, 632, combat.discard.length, 'DISCARD', '#8a8f98', 'pile-discard');
  if (combat.exhaustPile.length) {
    text(ctx, `Exhausted ${combat.exhaustPile.length}`, 1195, 622, 14, 'rgba(255,248,236,0.8)');
  }

  // Hand (fanned)
  G.handRects = [];
  const hand = combat.hand;
  const cardW = 152; const cardH = 212;
  const spacing = hand.length > 5 ? Math.min(122, 700 / hand.length) : 146;
  const startX = 640 - ((hand.length - 1) * spacing) / 2 - cardW / 2;
  hand.forEach((inst, i) => {
    const stats = cardStats(inst);
    const hovered = G.hoverUid === inst.uid;
    const selected = G.selectedUid === inst.uid;
    const lift = selected ? 46 : hovered ? 30 : 0;
    const x = startX + i * spacing;
    const y = STAGE_H - cardH + 34 - lift;
    const angle = (i - (hand.length - 1) / 2) * 0.045;
    const playable = canPlay(run, combat, inst);
    drawCard(ctx, inst, x, y, cardW, cardH, {
      angle, selected, cost: effectiveCost(combat, inst),
      glow: playable && stats.color === nextColor,
      unplayable: !playable,
    });
    text(ctx, String(i + 1), x + cardW - 14, y + 16, 15, 'rgba(35,32,58,0.55)');
    G.handRects.push({ x, y: y - 10, w: cardW, h: cardH, inst });
    region(G, x, y - 10, cardW, cardH, 'card', inst);
  });

  // End turn + incoming warning
  const incoming = incomingDamage(combat);
  if (incoming > 0) {
    text(ctx, `Incoming ${incoming}`, 1226, 528, 19, '#ff8a7a', 'right');
  }
  btn(G, 1046, 548, 180, 56, 'END TURN', 'end-turn', null, { size: 23, color: '#e63b2e', textColor: '#ffffff' });
  if (G.selectedUid) {
    text(ctx, 'Click an enemy to strike — Esc to cancel', 640, 430, 20, '#ffffff');
  }
}

function drawPile(G, x, y, count, label, color, action) {
  const { ctx } = G;
  roundRect(ctx, x, y, 104, 72, 10);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,236,0.85)'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, 104, 72, 10); ctx.stroke();
  text(ctx, '🃏', x + 52, y + 24, 26, '#ffffff');
  text(ctx, `${label} ${count}`, x + 52, y + 54, 16, '#ffffff');
  region(G, x, y, 104, 72, action);
}

export function drawReward(G) {
  const { ctx, reward } = G;
  drawSky(ctx, G.time);
  drawTopBar(G);
  labelPill(ctx, reward.title || 'VICTORY!', 640, 118, 42);
  const bits = [];
  if (reward.gold) bits.push(`+${reward.gold} gold`);
  if (reward.relic) bits.push(`${reward.relic.icon} ${reward.relic.name} — ${reward.relic.text}`);
  if (bits.length) labelPill(ctx, bits.join('   ·   '), 640, 166, 20, '#ffe9a8');
  if (reward.note) labelPill(ctx, reward.note, 640, 196, 16, '#ffd9a0');
  const chooseY = reward.note ? 230 : 206;
  const cardsY = reward.note ? 254 : 238;
  text(ctx, 'Choose a card for your deck:', 640, chooseY, 22, '#fff8ec');
  const cards = reward.cards;
  const cardW = 196; const cardH = 274;
  const startX = 640 - ((cards.length - 1) * 224) / 2 - cardW / 2;
  cards.forEach((inst, i) => {
    const x = startX + i * 224;
    const hovered = G.hoverUid === inst.uid;
    drawCard(ctx, inst, x, cardsY - (hovered ? 14 : 0), cardW, cardH, { glow: hovered });
    region(G, x, cardsY - 14, cardW, cardH + 14, 'reward-card', inst);
  });
  btn(G, 540, 552, 200, 56, 'Skip card', 'reward-skip', null, { color: '#fff8ec' });
}

export function drawShop(G) {
  const { ctx, run, shop } = G;
  drawSky(ctx, G.time);
  drawTopBar(G);
  text(ctx, '🪙 SKY SHOP', 640, 106, 40, '#ffffff');
  text(ctx, `You have ${run.gold} gold`, 640, 146, 20, PALETTE.gold);
  shop.cards.forEach((entry, i) => {
    const x = 92 + i * 172; const y = 178;
    if (entry.sold) {
      drawPanel(ctx, x, y, 152, 212);
      text(ctx, 'SOLD', x + 76, y + 106, 24, 'rgba(255,248,236,0.6)');
    } else {
      drawCard(ctx, entry.inst, x, y, 152, 212, { unplayable: run.gold < entry.price });
      region(G, x, y, 152, 212, 'shop-card', i);
    }
    text(ctx, entry.sold ? '' : `🪙 ${entry.price}`, x + 76, y + 236, 20, run.gold >= entry.price ? PALETTE.gold : '#ff8a7a');
  });
  // Relics + potion + removal row
  let x = 150;
  shop.relics.forEach((entry, i) => {
    drawPanel(ctx, x, 452, 250, 104, true);
    text(ctx, entry.sold ? 'SOLD' : `${entry.relic.icon} ${entry.relic.name}`, x + 125, 482, 20, PALETTE.ink);
    if (!entry.sold) {
      wrapText(ctx, entry.relic.text, x + 125, 510, 224, 15, '#5a5470', 19);
      text(ctx, `🪙 ${entry.price}`, x + 125, 540, 18, '#8a6503');
      region(G, x, 452, 250, 104, 'shop-relic', i);
    }
    x += 272;
  });
  drawPanel(ctx, x, 452, 200, 104, true);
  text(ctx, shop.potion.sold ? 'SOLD' : `${shop.potion.potion.icon} ${shop.potion.potion.name}`, x + 100, 482, 19, PALETTE.ink);
  if (!shop.potion.sold) {
    wrapText(ctx, shop.potion.potion.text, x + 100, 508, 180, 15, '#5a5470', 19);
    text(ctx, `🪙 ${shop.potion.price}`, x + 100, 540, 18, '#8a6503');
    region(G, x, 452, 200, 104, 'shop-potion');
  }
  btn(G, 150, 592, 300, 56, shop.removed ? 'Card removed ✓' : `Remove a card — 🪙 ${shop.removePrice}`,
    'shop-remove', null, { color: shop.removed ? '#b8b2c9' : '#fff8ec', size: 19 });
  btn(G, 830, 592, 300, 56, 'Leave shop →', 'shop-leave', null, { size: 22 });
}

export function drawRest(G) {
  const { ctx, run } = G;
  drawSky(ctx, G.time);
  drawTopBar(G);
  drawCourier(ctx, 340, 380, G.time);
  text(ctx, '🔥 REST ISLAND', 760, 150, 44, '#ffffff');
  wrapText(ctx, 'A warm campfire on a quiet island. The storm mutters far below. Choose one:',
    760, 206, 520, 20, '#fff8ec', 27);
  btn(G, 560, 280, 400, 68, `Rest — heal ${Math.floor(run.maxHp * 0.3)} HP`, 'rest-heal', null, { size: 24 });
  btn(G, 560, 372, 400, 68, 'Upgrade a card', 'rest-upgrade', null, { size: 24, color: '#2fa84f', textColor: '#ffffff' });
  text(ctx, `HP ${run.hp}/${run.maxHp} · Deck ${run.deck.length} cards`, 760, 492, 19, '#fff8ec');
}

export function drawEvent(G) {
  const { ctx, event } = G;
  drawSky(ctx, G.time);
  drawTopBar(G);
  drawPanel(ctx, 290, 110, 700, 500, true);
  text(ctx, event.art, 640, 196, 74, PALETTE.ink);
  text(ctx, event.title, 640, 272, 38, PALETTE.ink);
  wrapText(ctx, event.text, 640, 322, 580, 20, '#5a5470', 28);
  if (G.eventResult) {
    wrapText(ctx, G.eventResult, 640, 404, 580, 21, '#175c2c', 28);
    btn(G, 520, 486, 240, 58, 'Continue →', 'event-continue', null, { size: 23 });
  } else {
    event.choices.forEach((choice, i) => {
      btn(G, 390, 400 + i * 84, 500, 64, choice.label, 'event-choice', i,
        { size: 21, color: i === 0 ? PALETTE.gold : '#fff8ec' });
    });
  }
}

export function drawEnd(G) {
  const { ctx, run } = G;
  drawSky(ctx, G.time, run.won ? 0 : 1);
  if (run.won) drawCourier(ctx, 640, 330, G.time);
  text(ctx, run.won ? '🌞 DAWN RELIT!' : '🌑 THE NIGHT WINS', 640, 128, 58, '#ffffff');
  wrapText(ctx, run.won
    ? 'The Dawn Gate blazes open and morning pours across the shattered sky. Every letter arrives on time.'
    : 'The storm folds your route into darkness. Somewhere, a mailbox waits for a courier who will try again.',
  640, 186, 720, 21, '#fff8ec', 28);
  drawPanel(ctx, 440, 248, 400, 242, true);
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  const rows = [
    ['Islands cleared', `${Math.min(run.act * 8 + run.row + (run.won ? 1 : 0), 24)}/24`],
    ['Battles won', String(run.battlesWon)],
    ['Bosses felled', `${run.bossesWon}/3`],
    ['Cards played', String(run.cardsPlayed)],
    ['Biggest chain', `x${run.biggestChain}`],
    ['Deck size', String(run.deck.length)],
    ['Relics', String(run.relics.length)],
    ['Seed', String(run.seed)],
    ['Score', String(runScore(run))],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 486, 278 + i * 24, 18, '#5a5470', 'left', '600');
    text(ctx, v, 794, 278 + i * 24, 18, PALETTE.ink, 'right');
  });
  btn(G, 490, 524, 300, 62, '↻  NEW RUN', 'restart', null, { size: 25 });
}

export function drawCardGridOverlay(G, title, cards, action) {
  const { ctx } = G;
  ctx.fillStyle = 'rgba(20,16,40,0.78)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  text(ctx, title, 640, 52, 30, '#ffffff');
  const cardW = 128; const cardH = 178;
  const perRow = 8;
  cards.slice(0, 32).forEach((inst, i) => {
    const x = 92 + (i % perRow) * 140;
    const y = 86 + Math.floor(i / perRow) * 196;
    drawCard(ctx, inst, x, y, cardW, cardH, {});
    if (action) region(G, x, y, cardW, cardH, action, inst);
  });
  btn(G, 560, 656, 160, 48, 'Close', 'overlay-close', null, { color: '#fff8ec' });
}

export function drawHelp(G) {
  const { ctx } = G;
  ctx.fillStyle = 'rgba(20,16,40,0.82)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  drawPanel(ctx, 240, 70, 800, 580, true);
  text(ctx, 'HOW TO PLAY — PRISM POST', 640, 116, 30, PALETTE.ink);
  const lines = [
    '🌈 SPECTRUM CHAIN: play cards in rainbow order red→orange→gold→green→blue→violet.',
    'Chained cards deal +2 damage/block per chain step. Chain 3 refunds 1 Energy.',
    'Chain 5 fires a DAWN BURST: 10 damage to ALL enemies and draw 1.',
    '⚡ Energy refills each turn. Cards cost energy (top-left orb). Hand refills to 5.',
    'Enemy badges show their next move exactly: attack number, block, buff, curse.',
    'Vulnerable = +50% damage taken. Weak = -25% damage dealt. Block absorbs hits.',
    '🌞 Weather changes every turn — the forecast shows next turn too. Plan around it.',
    '🧭 Pick your road: battles, elites (relics), shops, rest, events, treasure, then the boss.',
    'After battles choose 1 of 3 cards. A lean deck chains better than a fat one.',
    'Controls: click card → click enemy · keys 1-5 · Enter end turn · Esc cancel · M mute.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 166 + i * 40, 18, PALETTE.ink, 'center', '600'));
  btn(G, 560, 578, 160, 48, 'Close', 'overlay-close', null, {});
}

export function drawFx(G) {
  const { ctx } = G;
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    text(ctx, f.text, f.x, f.y, f.size, f.color);
  }
  ctx.globalAlpha = 1;
  if (G.message && G.messageT > 0) {
    drawPanel(ctx, 340, 150, 600, 56);
    text(ctx, G.message, 640, 179, 22, PALETTE.gold);
  }
}
export { cardStats };
