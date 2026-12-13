// Combat engine: energy, hand, piles, spectrum chain, weather, intents.
// Pure logic (no DOM) so the sim test can auto-play whole runs.
import { SPECTRUM, WEATHERS, RUN, shuffle, pick, clamp } from './config.js';
import { cardStats, makeCardInstance } from './cards.js';
import { rollIntent, makeEnemy, ENEMY_KINDS } from './enemies.js';

export function startCombat(run, enemies, opts = {}) {
  const combat = {
    enemies, row: opts.row ?? run.row, elite: !!opts.elite, boss: !!opts.boss,
    act: opts.act ?? run.act ?? 0,
    hand: [], drawPile: shuffle(run.rng, run.deck), discard: [], exhaustPile: [],
    energy: RUN.energyPerTurn, maxEnergy: RUN.energyPerTurn,
    playerBlock: 0, status: { strength: 0, weak: 0, vuln: 0 },
    powers: [], chain: { count: 0, nextIdx: 0 },
    weather: pick(run.rng, WEATHERS), nextWeather: pick(run.rng, WEATHERS),
    turn: 1, over: false, won: false, cardsThisTurn: 0, cardsPlayedBattle: 0, log: [],
    events: [], // {kind:'dmg'|'block'|'heal'|'chain'|'burst'|'hurt', target, amount, text}
  };
  for (const e of enemies) rollIntent(run.rng, e, combat.row, combat.act);
  beginPlayerTurn(run, combat, true);
  return combat;
}

export function chainNextColor(combat) { return SPECTRUM[combat.chain.nextIdx]; }
export function hasPower(combat, id) { return combat.powers.includes(id); }

function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = shuffle(run.rng, combat.discard);
      combat.discard = [];
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

export function beginPlayerTurn(run, combat, first = false) {
  if (!first) {
    combat.weather = combat.nextWeather;
    combat.nextWeather = pick(run.rng, WEATHERS);
    combat.turn += 1;
  }
  if (!hasPower(combat, 'fortress')) combat.playerBlock = 0;
  combat.energy = combat.maxEnergy
    + (hasPower(combat, 'sails') ? 1 : 0)
    + (combat.weather.id === 'sunbreak' ? 1 : 0)
    + (run.relics.includes('dawn-bell') && first ? 1 : 0);
  combat.cardsThisTurn = 0;
  combat.chain = { count: 0, nextIdx: 0 };
  let draw = RUN.handSize + (combat.weather.id === 'still' ? 1 : 0)
    + (hasPower(combat, 'chorus') && !first ? 1 : 0);
  drawCards(run, combat, draw);
  if (run.relics.includes('paper-crane') && first) drawCards(run, combat, 1);
}

export function effectiveCost(combat, inst) {
  const stats = cardStats(inst);
  let cost = stats.cost;
  if (combat.weather.id === 'tailwind' && combat.cardsThisTurn === 0 && cost > 0) cost -= 1;
  return Math.max(0, cost);
}
export function canPlay(run, combat, inst) {
  const stats = cardStats(inst);
  return !combat.over && stats.type !== 'curse' && effectiveCost(combat, inst) <= combat.energy;
}

function damageEnemy(run, combat, enemy, raw) {
  let amount = raw;
  if (enemy.status.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  combat.events.push({ kind: 'dmg', target: enemy, amount: dealt, blocked });
  if ((enemy.boss || ENEMY_KINDS[enemy.kindId]?.boss) && enemy.phase === 1 && enemy.hp <= enemy.maxHp / 2 && enemy.hp > 0) {
    enemy.phase = 2;
    enemy.status.strength += 3;
    combat.events.push({
      kind: 'text', target: enemy,
      text: enemy.kindId === 'long-night' ? 'THE NIGHT DEEPENS!' : 'THE BOSS RAGES!',
    });
  }
  return dealt;
}

function hurtPlayer(run, combat, raw) {
  let amount = raw;
  if (combat.status.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(combat.playerBlock, amount);
  combat.playerBlock -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  combat.events.push({ kind: 'hurt', amount: dealt, blocked });
  if (run.hp <= 0) { run.hp = 0; combat.over = true; combat.won = false; }
  return dealt;
}

export function playCard(run, combat, inst, target) {
  if (!canPlay(run, combat, inst)) return false;
  const stats = cardStats(inst);
  combat.energy -= effectiveCost(combat, inst);
  combat.cardsThisTurn += 1;
  combat.cardsPlayedBattle += 1;
  run.cardsPlayed += 1;
  if (run.relics.includes('ink-bottle') && combat.cardsPlayedBattle % 6 === 0) {
    drawCards(run, combat, 1);
  }
  combat.hand = combat.hand.filter((c) => c.uid !== inst.uid);

  // Spectrum chain: playing the next rainbow color builds it.
  let chainBonus = 0;
  if (stats.color !== 'colorless') {
    const idx = SPECTRUM.indexOf(stats.color);
    if (idx === combat.chain.nextIdx) {
      combat.chain.count += 1;
      chainBonus = 2 * combat.chain.count + (hasPower(combat, 'heart') ? 2 : 0);
      combat.events.push({ kind: 'chain', amount: combat.chain.count, color: stats.color });
      if (combat.chain.count === 3) {
        combat.energy += 1;
        combat.events.push({ kind: 'text', text: 'Chain 3: +1 Energy!' });
      }
      if (combat.chain.count >= 5) {
        combat.events.push({ kind: 'burst', text: 'DAWN BURST!' });
        for (const e of combat.enemies.filter((x) => x.hp > 0)) damageEnemy(run, combat, e, 10);
        drawCards(run, combat, 1);
        run.biggestChain = Math.max(run.biggestChain, 5);
        combat.chain = { count: 0, nextIdx: 0 };
      } else {
        combat.chain.nextIdx = (idx + 1) % SPECTRUM.length;
      }
      run.biggestChain = Math.max(run.biggestChain, combat.chain.count);
    } else {
      combat.chain = { count: 1, nextIdx: (idx + 1) % SPECTRUM.length };
    }
  }

  const alive = combat.enemies.filter((e) => e.hp > 0);
  const chosen = target && target.hp > 0 ? target : alive[0];
  if (stats.dmg) {
    let dmg = stats.dmg + combat.status.strength + chainBonus
      + (run.relics.includes('ember-postage') ? 1 : 0);
    if (stats.chainScale) dmg += stats.chainScale * combat.chain.count;
    if (stats.blockScale) dmg += combat.playerBlock;
    if (combat.status.weak > 0) dmg = Math.floor(dmg * 0.75);
    const targets = stats.aoe ? alive : (chosen ? [chosen] : []);
    for (const t of targets) {
      for (let h = 0; h < (stats.hits || 1); h++) if (t.hp > 0) damageEnemy(run, combat, t, dmg);
    }
  }
  if (stats.block) {
    let block = stats.block + chainBonus;
    if (combat.weather.id === 'rain') block = Math.floor(block * 1.5);
    combat.playerBlock += block;
    combat.events.push({ kind: 'block', amount: block });
  }
  if (stats.vuln && chosen) chosen.status.vuln += stats.vuln;
  if (stats.weak && chosen) chosen.status.weak += stats.weak;
  if (stats.strength) combat.status.strength += stats.strength;
  if (stats.energy) combat.energy += stats.energy;
  if (stats.heal) {
    const healed = Math.min(stats.heal, run.maxHp - run.hp);
    run.hp += healed;
    combat.events.push({ kind: 'heal', amount: healed });
  }
  if (stats.selfDmg) hurtPlayer(run, combat, stats.selfDmg);
  if (stats.power) combat.powers.push(stats.power);
  if (stats.draw) drawCards(run, combat, stats.draw);

  if (stats.exhaust || stats.type === 'power') combat.exhaustPile.push(inst);
  else combat.discard.push(inst);
  checkCombatEnd(run, combat);
  return true;
}

function checkCombatEnd(run, combat) {
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true; combat.won = true;
  }
}

export function endTurn(run, combat) {
  if (combat.over) return;
  // Unplayed hand discards (curses included).
  combat.discard.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || combat.over) continue;
    const intent = enemy.intent;
    enemy.lunge = 1;
    if (intent.type === 'attack') {
      let amount = intent.amount + (combat.weather.id === 'headwind' ? 2 : 0)
        - (run.relics.includes('iron-umbrella') ? 1 : 0);
      if (enemy.status.weak > 0) amount = Math.floor(amount * 0.75);
      hurtPlayer(run, combat, amount);
    } else if (intent.type === 'defend') {
      enemy.block += intent.amount;
      combat.events.push({ kind: 'eblock', target: enemy, amount: intent.amount });
    } else if (intent.type === 'buff') {
      enemy.status.strength += intent.amount;
      combat.events.push({ kind: 'text', target: enemy, text: 'Strength up!' });
    } else if (intent.type === 'curse') {
      combat.discard.push(makeCardInstance('soggy-letter'));
      combat.events.push({ kind: 'text', text: 'A Soggy Letter clogs your deck!' });
    } else if (intent.type === 'debuff') {
      combat.status.weak += 1;
      combat.events.push({ kind: 'text', text: 'You are Weakened!' });
    } else if (intent.type === 'summon' && combat.enemies.filter((e) => e.hp > 0).length < 3) {
      const crow = makeEnemy(run.rng, 'eclipse-crow', combat.row, false, combat.act);
      rollIntent(run.rng, crow, combat.row, combat.act);
      combat.enemies.push(crow);
      combat.events.push({ kind: 'text', text: 'The Night calls a crow!' });
    }
    enemy.status.vuln = Math.max(0, enemy.status.vuln - 1);
    enemy.status.weak = Math.max(0, enemy.status.weak - 1);
    rollIntent(run.rng, enemy, combat.row, combat.act);
  }
  combat.status.weak = Math.max(0, combat.status.weak - 1);
  combat.status.vuln = Math.max(0, combat.status.vuln - 1);
  if (!combat.over) beginPlayerTurn(run, combat);
  checkCombatEnd(run, combat);
}

export function incomingDamage(combat) {
  return combat.enemies.filter((e) => e.hp > 0 && e.intent?.type === 'attack')
    .reduce((sum, e) => sum + e.intent.amount, 0);
}
export { clamp };
