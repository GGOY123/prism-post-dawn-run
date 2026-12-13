// Branching sky-map: 7 rows of rooms, then the Dawn Gate boss row.
// Every node is reachable from the start and every path ends at the boss.
import { randInt, pick, ACTS } from './config.js';

export const NODE_META = {
  battle: { icon: '⚔️', label: 'Battle', color: '#e63b2e' },
  elite: { icon: '▲', label: 'Elite', color: '#f07d1a' },
  shop: { icon: '🪙', label: 'Shop', color: '#e9b10c' },
  rest: { icon: '🔥', label: 'Rest', color: '#2fa84f' },
  event: { icon: '?', label: 'Event', color: '#7d3fd1' },
  treasure: { icon: '💎', label: 'Treasure', color: '#2470d8' },
  boss: { icon: '🌅', label: 'Dawn Gate', color: '#23203a' },
};

function nodeTypeFor(rng, row) {
  if (row === 0) return 'battle';
  if (row === 3) return pick(rng, ['treasure', 'rest', 'battle', 'event']);
  if (row === 6) return pick(rng, ['rest', 'elite', 'shop', 'battle']);
  const roll = rng();
  if (roll < 0.46) return 'battle';
  if (roll < 0.60) return 'elite';
  if (roll < 0.72) return 'event';
  if (roll < 0.84) return 'shop';
  if (roll < 0.93) return 'rest';
  return 'treasure';
}

export function generateMap(rng, act = 0) {
  const rows = [];
  let id = 0;
  for (let row = 0; row < 7; row++) {
    const count = row === 0 ? 3 : randInt(rng, 3, 4);
    const nodes = [];
    for (let col = 0; col < count; col++) {
      nodes.push({
        id: id++, row, col, type: nodeTypeFor(rng, row), act,
        x: 0, y: 0, next: [], done: false,
      });
    }
    rows.push(nodes);
  }
  rows.push([{
    id: id++, row: 7, col: 0, type: 'boss', act,
    label: ACTS[act].bossLabel, x: 0, y: 0, next: [], done: false,
  }]);
  // Edges: each node links to the 1-2 nearest nodes in the next row.
  for (let row = 0; row < 7; row++) {
    const cur = rows[row]; const nxt = rows[row + 1];
    for (const node of cur) {
      const frac = cur.length === 1 ? 0.5 : node.col / (cur.length - 1);
      const sorted = nxt.slice().sort((a, b) => {
        const fa = nxt.length === 1 ? 0.5 : a.col / (nxt.length - 1);
        const fb = nxt.length === 1 ? 0.5 : b.col / (nxt.length - 1);
        return Math.abs(fa - frac) - Math.abs(fb - frac);
      });
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.65) node.next.push(sorted[1].id);
    }
    // Guarantee every next-row node has at least one incoming edge.
    for (const target of nxt) {
      if (!cur.some((n) => n.next.includes(target.id))) {
        pick(rng, cur).next.push(target.id);
      }
    }
  }
  // Layout positions for the map screen (boss at top).
  const all = rows.flat();
  for (const node of all) {
    const rowNodes = rows[node.row];
    const frac = rowNodes.length === 1 ? 0.5 : node.col / (rowNodes.length - 1);
    node.x = 300 + frac * 680 + (node.row % 2 ? 18 : -18);
    node.y = 620 - node.row * 74;
  }
  return { rows, byId: Object.fromEntries(all.map((n) => [n.id, n])) };
}

export function reachableNodes(map, currentId) {
  if (currentId === null || currentId === undefined) return map.rows[0];
  return map.byId[currentId].next.map((id) => map.byId[id]);
}
