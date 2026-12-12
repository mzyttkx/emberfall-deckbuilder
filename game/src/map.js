// The road: ten floors of branching rooms ending at the Sovereign.
// Node types are rolled with weights, then softened so no floor is all pain.

import { weightedPick } from './random.js';

export const NODE_META = {
  fight: { icon: '⚔️', label: 'Fight' },
  elite: { icon: '💀', label: 'Elite' },
  rest: { icon: '🔥', label: 'Campfire' },
  shop: { icon: '🪙', label: 'Merchant' },
  event: { icon: '❓', label: 'Unknown' },
  boss: { icon: '👑', label: 'The Sovereign' },
};

export function generateMap(rng) {
  const floors = [];
  for (let floor = 0; floor < 10; floor++) {
    if (floor === 9) { floors.push([{ id: 'f9n0', floor, type: 'boss', x: 0.5, next: [] }]); continue; }
    const count = floor === 0 ? 3 : 2 + Math.floor(rng() * 3);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({ id: `f${floor}n${i}`, floor, type: rollType(rng, floor), x: count === 1 ? 0.5 : i / (count - 1), next: [] });
    }
    if (floor === 8) row.forEach(node => { node.type = 'rest'; }); // breathe before the throne
    floors.push(row);
  }
  for (let floor = 0; floor < 9; floor++) {
    for (const node of floors[floor]) {
      const targets = floors[floor + 1]
        .map((t, i) => ({ t, i, d: Math.abs(t.x - node.x) }))
        .sort((a, b) => a.d - b.d);
      node.next = [targets[0].i];
      if (targets[1] && rng() < 0.55) node.next.push(targets[1].i);
    }
    // Guarantee every room above is reachable from somewhere below.
    floors[floor + 1].forEach((target, i) => {
      if (!floors[floor].some(node => node.next.includes(i))) {
        const nearest = floors[floor].slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(i);
      }
    });
  }
  return floors;
}

function rollType(rng, floor) {
  if (floor === 0) return 'fight';
  return weightedPick(rng, [
    ['fight', floor < 3 ? 62 : 48],
    ['elite', floor < 3 ? 0 : 14],
    ['rest', 14],
    ['shop', 10],
    ['event', 16],
  ]);
}
