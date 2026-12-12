// Relics: small permanent rules that bend a run. Hooks are read by combat.js
// and main.js by id, so each relic is one line of data here.

export const RELICS = [
  { id: 'lantern', name: 'Wayfarer Lantern', icon: '🏮', text: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'heart', name: 'Kiln Heart', icon: '❤️‍🔥', text: 'Gain 12 Max HP. Heal 12 HP.' },
  { id: 'aegis', name: 'Cracked Aegis', icon: '🔰', text: 'Start each combat with 8 Block.' },
  { id: 'fang', name: 'Wolf Fang', icon: '🦷', text: 'Start each combat with 1 Strength.' },
  { id: 'purse', name: 'Gilded Purse', icon: '👛', text: 'Gain 40% more gold from combat.' },
  { id: 'vial', name: 'Ember Vial', icon: '🧪', text: 'Heal 4 HP after each combat.' },
  { id: 'battery', name: 'Storm Battery', icon: '🔋', text: 'Gain 1 Energy on the first turn of each combat.' },
  { id: 'mirror', name: 'Mirror Shard', icon: '🪞', text: 'The first Attack each combat deals double damage.' },
  { id: 'boots', name: 'Ashwalker Boots', icon: '🥾', text: 'Resting heals 50% instead of 30%.' },
  { id: 'crown', name: 'Cinder Crown', icon: '👑', text: 'Start each combat with 2 Strength, but lose 4 HP.' },
];
export function relicById(id) { return RELICS.find(r => r.id === id); }
export function rollRelic(rng, owned) {
  const pool = RELICS.filter(r => !owned.includes(r.id));
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length)];
}
