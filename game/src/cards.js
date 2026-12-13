// Card pool for Prism Post: 50 cards across six spectrum colors + colorless.
// Playing cards in rainbow order builds the chain (see combat.js).
// Effect fields are all optional numbers: dmg, hits, aoe, block, draw,
// energy, heal, vuln, weak, strength, selfDmg, exhaust, retainBlock.
export const CARD_POOL = [
  // Starter deck pieces
  { id: 'prism-strike', name: 'Prism Strike', color: 'red', cost: 1, type: 'attack', rarity: 'starter', glyph: '💎', dmg: 7, text: 'Deal 7 damage.' },
  { id: 'glass-guard', name: 'Glass Guard', color: 'blue', cost: 1, type: 'skill', rarity: 'starter', glyph: '🔷', block: 6, text: 'Gain 6 Block.' },
  { id: 'sunbeam', name: 'Sunbeam', color: 'gold', cost: 1, type: 'attack', rarity: 'starter', glyph: '🌞', dmg: 4, draw: 1, text: 'Deal 4 damage. Draw 1.' },
  { id: 'leaf-mend', name: 'Leaf Mend', color: 'green', cost: 1, type: 'skill', rarity: 'starter', glyph: '🌿', heal: 3, text: 'Heal 3 HP.' },
  { id: 'violet-hex', name: 'Violet Hex', color: 'violet', cost: 1, type: 'skill', rarity: 'starter', glyph: '🌙', vuln: 2, text: 'Apply 2 Vulnerable.' },
  // Common
  { id: 'ember-arc', name: 'Ember Arc', color: 'orange', cost: 1, type: 'attack', rarity: 'common', glyph: '🌈', dmg: 7, text: 'Deal 7 damage.' },
  { id: 'kite-dive', name: 'Kite Dive', color: 'red', cost: 0, type: 'attack', rarity: 'common', glyph: '🪁', dmg: 3, text: 'Deal 3 damage.' },
  { id: 'rain-cape', name: 'Rain Cape', color: 'blue', cost: 1, type: 'skill', rarity: 'common', glyph: '☂️', block: 8, text: 'Gain 8 Block.' },
  { id: 'sprout-shield', name: 'Sprout Shield', color: 'green', cost: 1, type: 'skill', rarity: 'common', glyph: '🍀', block: 4, heal: 2, text: 'Gain 4 Block. Heal 2.' },
  { id: 'golden-hour', name: 'Golden Hour', color: 'gold', cost: 1, type: 'skill', rarity: 'common', glyph: '🌤️', energy: 1, draw: 1, text: 'Gain 1 Energy. Draw 1.' },
  { id: 'dusk-feint', name: 'Dusk Feint', color: 'violet', cost: 1, type: 'skill', rarity: 'common', glyph: '🌘', block: 4, weak: 1, text: 'Gain 4 Block. Apply 1 Weak.' },
  { id: 'twin-sparks', name: 'Twin Sparks', color: 'orange', cost: 1, type: 'attack', rarity: 'common', glyph: '✨', dmg: 3, hits: 2, text: 'Deal 3 damage twice.' },
  { id: 'postmark', name: 'Postmark', color: 'colorless', cost: 0, type: 'skill', rarity: 'common', glyph: '✉️', draw: 2, exhaust: 1, text: 'Draw 2. Exhaust.' },
  { id: 'headwind-cut', name: 'Headwind Cut', color: 'red', cost: 2, type: 'attack', rarity: 'common', glyph: '⚔️', dmg: 13, text: 'Deal 13 damage.' },
  { id: 'mist-veil', name: 'Mist Veil', color: 'blue', cost: 0, type: 'skill', rarity: 'common', glyph: '🌫️', block: 3, draw: 1, text: 'Gain 3 Block. Draw 1.' },
  // Uncommon
  { id: 'spectrum-lance', name: 'Spectrum Lance', color: 'violet', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🔱', dmg: 8, chainScale: 3, text: 'Deal 8 + 3 per Chain.' },
  { id: 'dawn-chorus', name: 'Dawn Chorus', color: 'gold', cost: 1, type: 'power', rarity: 'uncommon', glyph: '🎵', power: 'chorus', text: 'Power: at turn start, draw 1.' },
  { id: 'tailwind-sails', name: 'Tailwind Sails', color: 'green', cost: 1, type: 'power', rarity: 'uncommon', glyph: '⛵', power: 'sails', text: 'Power: +1 Energy each turn.' },
  { id: 'storm-lantern', name: 'Storm Lantern', color: 'orange', cost: 1, type: 'attack', rarity: 'uncommon', glyph: '💥', dmg: 5, aoe: 1, text: 'Deal 5 damage to ALL enemies.' },
  { id: 'glass-cannon', name: 'Glass Cannon', color: 'red', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '☄️', dmg: 20, selfDmg: 3, text: 'Deal 20 damage. Lose 3 HP.' },
  { id: 'aurora-wall', name: 'Aurora Wall', color: 'green', cost: 2, type: 'skill', rarity: 'uncommon', glyph: '🧱', block: 14, text: 'Gain 14 Block.' },
  { id: 'eclipse-mark', name: 'Eclipse Mark', color: 'violet', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🌑', vuln: 3, weak: 1, text: 'Apply 3 Vulnerable, 1 Weak.' },
  { id: 'courier-rush', name: 'Courier Rush', color: 'orange', cost: 0, type: 'skill', rarity: 'uncommon', glyph: '💨', draw: 2, exhaust: 1, text: 'Draw 2. Exhaust.' },
  { id: 'sunforge', name: 'Sunforge', color: 'gold', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🔨', strength: 1, text: 'Gain 1 Strength.' },
  { id: 'tide-mirror', name: 'Tide Mirror', color: 'blue', cost: 1, type: 'attack', rarity: 'uncommon', glyph: '🪞', dmg: 4, blockScale: 1, text: 'Deal 4 + your Block.' },
  // Rare
  { id: 'full-spectrum', name: 'Full Spectrum', color: 'colorless', cost: 2, type: 'attack', rarity: 'rare', glyph: '🌈', dmg: 9, aoe: 1, draw: 1, text: 'Deal 9 to ALL. Draw 1.' },
  { id: 'dawn-breaker', name: 'Dawn Breaker', color: 'red', cost: 3, type: 'attack', rarity: 'rare', glyph: '🌅', dmg: 28, text: 'Deal 28 damage.' },
  { id: 'second-sunrise', name: 'Second Sunrise', color: 'gold', cost: 2, type: 'skill', rarity: 'rare', glyph: '🌞', heal: 10, energy: 1, exhaust: 1, text: 'Heal 10. Gain 1 Energy. Exhaust.' },
  { id: 'prism-heart', name: 'Prism Heart', color: 'violet', cost: 1, type: 'power', rarity: 'rare', glyph: '💜', power: 'heart', text: 'Power: Chain bonus +2.' },
  { id: 'sky-fortress', name: 'Sky Fortress', color: 'blue', cost: 2, type: 'power', rarity: 'rare', glyph: '🏰', power: 'fortress', block: 8, text: 'Gain 8 Block. Power: Block stays.' },
  { id: 'rainbow-bridge', name: 'Rainbow Bridge', color: 'green', cost: 1, type: 'skill', rarity: 'rare', glyph: '🌈', draw: 3, energy: 1, exhaust: 1, text: 'Draw 3. Gain 1 Energy. Exhaust.' },
  // Expansion set: chain payoffs, weather riders and courier tricks
  { id: 'scarlet-comet', name: 'Scarlet Comet', color: 'red', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '☄️', dmg: 6, hits: 3, text: 'Deal 6 damage 3 times.' },
  { id: 'ember-mail', name: 'Ember Mail', color: 'orange', cost: 1, type: 'attack', rarity: 'common', glyph: '📬', dmg: 5, draw: 1, text: 'Deal 5 damage. Draw 1.' },
  { id: 'solar-flare', name: 'Solar Flare', color: 'gold', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🌞', dmg: 11, weak: 1, text: 'Deal 11 damage. Apply 1 Weak.' },
  { id: 'vine-ladder', name: 'Vine Ladder', color: 'green', cost: 1, type: 'skill', rarity: 'common', glyph: '🌿', block: 5, draw: 1, text: 'Gain 5 Block. Draw 1.' },
  { id: 'tide-spear', name: 'Tide Spear', color: 'blue', cost: 1, type: 'attack', rarity: 'common', glyph: '🔱', dmg: 8, text: 'Deal 8 damage.' },
  { id: 'umbra-veil', name: 'Umbra Veil', color: 'violet', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🌘', block: 7, vuln: 1, text: 'Gain 7 Block. Apply 1 Vulnerable.' },
  { id: 'ruby-posthorn', name: 'Ruby Posthorn', color: 'red', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '📯', energy: 1, draw: 1, exhaust: 1, text: 'Gain 1 Energy. Draw 1. Exhaust.' },
  { id: 'copper-kite', name: 'Copper Kite', color: 'orange', cost: 0, type: 'attack', rarity: 'common', glyph: '🪁', dmg: 4, text: 'Deal 4 damage.' },
  { id: 'gilded-envelope', name: 'Gilded Envelope', color: 'gold', cost: 0, type: 'skill', rarity: 'common', glyph: '✉️', draw: 1, energy: 1, exhaust: 1, text: 'Draw 1. Gain 1 Energy. Exhaust.' },
  { id: 'moss-mailbox', name: 'Moss Mailbox', color: 'green', cost: 2, type: 'skill', rarity: 'uncommon', glyph: '📮', block: 10, heal: 3, text: 'Gain 10 Block. Heal 3 HP.' },
  { id: 'harbor-bell', name: 'Harbor Bell', color: 'blue', cost: 2, type: 'skill', rarity: 'rare', glyph: '🔔', block: 12, draw: 2, text: 'Gain 12 Block. Draw 2.' },
  { id: 'void-stamp', name: 'Void Stamp', color: 'violet', cost: 2, type: 'attack', rarity: 'rare', glyph: '🕳️', dmg: 10, vuln: 2, text: 'Deal 10 damage. Apply 2 Vulnerable.' },
  { id: 'chain-lightning', name: 'Chain Lightning', color: 'orange', cost: 2, type: 'attack', rarity: 'rare', glyph: '⚡', dmg: 5, aoe: 1, chainScale: 2, text: 'Deal 5 + 2 per Chain to ALL.' },
  { id: 'dawn-parade', name: 'Dawn Parade', color: 'gold', cost: 3, type: 'attack', rarity: 'rare', glyph: '🎺', dmg: 16, draw: 2, text: 'Deal 16 damage. Draw 2.' },
  { id: 'sky-garden', name: 'Sky Garden', color: 'green', cost: 2, type: 'power', rarity: 'rare', glyph: '🌻', power: 'chorus', heal: 4, text: 'Heal 4. Power: at turn start, draw 1.' },
  { id: 'prism-shard', name: 'Prism Shard', color: 'colorless', cost: 1, type: 'attack', rarity: 'common', glyph: '💎', dmg: 6, chainScale: 1, text: 'Deal 6 + 1 per Chain.' },
  { id: 'night-post', name: 'Night Post', color: 'violet', cost: 1, type: 'attack', rarity: 'common', glyph: '🦉', dmg: 7, weak: 1, text: 'Deal 7 damage. Apply 1 Weak.' },
  { id: 'storm-saddle', name: 'Storm Saddle', color: 'red', cost: 2, type: 'skill', rarity: 'uncommon', glyph: '🐎', strength: 2, selfDmg: 2, text: 'Gain 2 Strength. Lose 2 HP.' },
  // Curses (added by enemies/events, unplayable)
  { id: 'soggy-letter', name: 'Soggy Letter', color: 'colorless', cost: 99, type: 'curse', rarity: 'curse', glyph: '✉️', text: 'Unplayable. Clogs your hand.' },
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((c) => [c.id, c]));
let uidCounter = 1;
export function makeCardInstance(defId, upgraded = false) {
  return { uid: uidCounter++, defId, upgraded };
}
export function starterDeck() {
  const ids = ['prism-strike', 'prism-strike', 'prism-strike', 'prism-strike',
    'glass-guard', 'glass-guard', 'glass-guard', 'sunbeam', 'leaf-mend', 'violet-hex'];
  return ids.map((id) => makeCardInstance(id));
}
// Upgraded numbers: +3 damage/block, +2 heal, cost -1 on 2+ cost rares.
export function cardStats(inst) {
  const def = CARD_BY_ID[inst.defId];
  if (!inst.upgraded) return def;
  const s = { ...def, name: `${def.name}+` };
  if (s.dmg) s.dmg += 3;
  if (s.block) s.block += 3;
  if (s.heal) s.heal += 2;
  if (s.vuln) s.vuln += 1;
  if (def.rarity === 'rare' && s.cost > 1) s.cost -= 1;
  s.text = def.text.replace(/\d+/, (m) => String(Number(m) + 3));
  return s;
}
export function rewardPool(rarity) {
  return CARD_POOL.filter((c) => c.rarity === rarity);
}
