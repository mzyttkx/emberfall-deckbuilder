// The card pool. A card is data plus one play() verb; combat.js supplies the
// helpers (hit, guard, drawCards...) so cards never reach into the DOM.
// Upgraded copies carry plus:true and read their numbers through n().

export const CARD_POOL = [
  // Starter cards
  { id: 'strike', name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', icon: '🗡️', target: 'enemy',
    text: c => `Deal ${n(c, 6, 9)} damage.`, play: (c, t, h) => h.hit(t, n(c, 6, 9)) },
  { id: 'guard', name: 'Ashen Guard', cost: 1, type: 'skill', rarity: 'starter', icon: '🛡️', target: 'none',
    text: c => `Gain ${n(c, 5, 8)} Block.`, play: (c, t, h) => h.guard(n(c, 5, 8)) },
  // Commons
  { id: 'jab', name: 'Cinder Jab', cost: 0, type: 'attack', rarity: 'common', icon: '👊', target: 'enemy',
    text: c => `Deal ${n(c, 4, 6)} damage.`, play: (c, t, h) => h.hit(t, n(c, 4, 6)) },
  { id: 'sweep', name: 'Sweeping Arc', cost: 1, type: 'attack', rarity: 'common', icon: '🌙', target: 'all',
    text: c => `Deal ${n(c, 5, 8)} damage to ALL enemies.`, play: (c, t, h) => h.hitAll(n(c, 5, 8)) },
  { id: 'brace', name: 'Brace', cost: 1, type: 'skill', rarity: 'common', icon: '🧱', target: 'none',
    text: c => `Gain ${n(c, 8, 11)} Block.`, play: (c, t, h) => h.guard(n(c, 8, 11)) },
  { id: 'kindle', name: 'Kindle', cost: 1, type: 'skill', rarity: 'common', icon: '🔥', target: 'enemy',
    text: c => `Apply ${n(c, 4, 6)} Ember.`, play: (c, t, h) => h.apply(t, 'ember', n(c, 4, 6)) },
  { id: 'study', name: 'Battle Study', cost: 1, type: 'skill', rarity: 'common', icon: '📖', target: 'none',
    text: c => `Draw ${n(c, 2, 3)} cards.`, play: (c, t, h) => h.drawCards(n(c, 2, 3)) },
  { id: 'expose', name: 'Expose', cost: 1, type: 'skill', rarity: 'common', icon: '🎯', target: 'enemy',
    text: c => `Apply ${n(c, 2, 3)} Vulnerable.`, play: (c, t, h) => h.apply(t, 'vulnerable', n(c, 2, 3)) },
  { id: 'sap', name: 'Sap Strength', cost: 1, type: 'skill', rarity: 'common', icon: '🌫️', target: 'enemy',
    text: c => `Apply ${n(c, 2, 3)} Weak.`, play: (c, t, h) => h.apply(t, 'weak', n(c, 2, 3)) },
  { id: 'shove', name: 'Shove', cost: 1, type: 'attack', rarity: 'common', icon: '💨', target: 'enemy',
    text: c => `Deal ${n(c, 5, 7)} damage. Apply 1 Weak.`,
    play: (c, t, h) => { h.hit(t, n(c, 5, 7)); h.apply(t, 'weak', 1); } },
  { id: 'rally', name: 'Rally', cost: 0, type: 'skill', rarity: 'common', icon: '📣', target: 'none',
    text: c => `Gain ${n(c, 4, 7)} Block.`, play: (c, t, h) => h.guard(n(c, 4, 7)) },
  // Uncommons
  { id: 'flurry', name: 'Flurry of Sparks', cost: 1, type: 'attack', rarity: 'uncommon', icon: '✨', target: 'enemy',
    text: c => `Deal ${n(c, 3, 4)} damage ${n(c, 3, 4)} times.`,
    play: (c, t, h) => { for (let i = 0; i < n(c, 3, 4); i++) h.hit(t, n(c, 3, 4)); } },
  { id: 'heavy', name: 'Falling Beam', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🪵', target: 'enemy',
    text: c => `Deal ${n(c, 16, 22)} damage.`, play: (c, t, h) => h.hit(t, n(c, 16, 22)) },
  { id: 'wall', name: 'Iron Wall', cost: 2, type: 'skill', rarity: 'uncommon', icon: '🏰', target: 'none',
    text: c => `Gain ${n(c, 14, 18)} Block.`, play: (c, t, h) => h.guard(n(c, 14, 18)) },
  { id: 'surge', name: 'Surge', cost: 0, type: 'skill', rarity: 'uncommon', icon: '⚡', target: 'none',
    text: c => `Gain ${n(c, 1, 2)} Energy. Exhaust.`, exhaust: true,
    play: (c, t, h) => h.gainEnergy(n(c, 1, 2)) },
  { id: 'ignite', name: 'Ignite', cost: 1, type: 'attack', rarity: 'uncommon', icon: '☄️', target: 'enemy',
    text: c => `Deal ${n(c, 7, 10)} damage. Apply ${n(c, 3, 5)} Ember.`,
    play: (c, t, h) => { h.hit(t, n(c, 7, 10)); h.apply(t, 'ember', n(c, 3, 5)); } },
  { id: 'secondwind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🍃', target: 'none',
    text: c => `Heal ${n(c, 5, 8)} HP. Exhaust.`, exhaust: true,
    play: (c, t, h) => h.heal(n(c, 5, 8)) },
  { id: 'tempo', name: 'Tempo', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🥁', target: 'none',
    text: c => `Draw ${n(c, 1, 2)} card${c.plus ? 's' : ''}. Gain 1 Energy.`,
    play: (c, t, h) => { h.drawCards(n(c, 1, 2)); h.gainEnergy(1); } },
  { id: 'riposte', name: 'Riposte', cost: 1, type: 'attack', rarity: 'uncommon', icon: '🤺', target: 'enemy',
    text: c => `Gain ${n(c, 6, 8)} Block. Deal ${n(c, 6, 8)} damage.`,
    play: (c, t, h) => { h.guard(n(c, 6, 8)); h.hit(t, n(c, 6, 8)); } },
  // Rares and powers
  { id: 'inferno', name: 'Inferno', cost: 2, type: 'attack', rarity: 'rare', icon: '🌋', target: 'all',
    text: c => `Deal ${n(c, 12, 16)} damage to ALL. Apply 3 Ember to ALL.`,
    play: (c, t, h) => { h.hitAll(n(c, 12, 16)); h.applyAll('ember', 3); } },
  { id: 'execution', name: 'Execution', cost: 2, type: 'attack', rarity: 'rare', icon: '🪓', target: 'enemy',
    text: c => `Deal ${n(c, 14, 18)} damage. Double if the enemy is Vulnerable.`,
    play: (c, t, h) => h.hit(t, n(c, 14, 18) * (t.status.vulnerable > 0 ? 2 : 1), true) },
  { id: 'phoenix', name: 'Phoenix Heart', cost: 2, type: 'power', rarity: 'rare', icon: '🦅', target: 'none',
    text: c => `At the start of your turn, gain ${n(c, 4, 6)} Block.`,
    play: (c, t, h) => h.addPower('phoenix', n(c, 4, 6)) },
  { id: 'fury', name: 'Banked Fury', cost: 1, type: 'power', rarity: 'uncommon', icon: '💢', target: 'none',
    text: c => `Gain ${n(c, 2, 3)} Strength.`,
    play: (c, t, h) => h.addStrength(n(c, 2, 3)) },
  { id: 'embersoul', name: 'Ember Soul', cost: 1, type: 'power', rarity: 'uncommon', icon: '🕯️', target: 'none',
    text: c => `At the start of your turn, apply ${n(c, 2, 3)} Ember to a random enemy.`,
    play: (c, t, h) => h.addPower('embersoul', n(c, 2, 3)) },
  { id: 'bulwark', name: 'Bulwark Stance', cost: 2, type: 'power', rarity: 'rare', icon: '🗿', target: 'none',
    text: c => `Block is not removed at the start of your turn${c.plus ? '. Gain 6 Block now' : ''}.`,
    play: (c, t, h) => { h.addPower('bulwark', 1); if (c.plus) h.guard(6); } },
];

function n(card, base, upgraded) { return card.plus ? upgraded : base; }

const BY_ID = new Map(CARD_POOL.map(c => [c.id, c]));
let uid = 1;
export function makeCard(id, plus = false) {
  const def = BY_ID.get(id);
  return { ...def, uid: uid++, plus };
}
export function starterDeck() {
  return [
    ...Array.from({ length: 5 }, () => makeCard('strike')),
    ...Array.from({ length: 4 }, () => makeCard('guard')),
    makeCard('kindle'),
  ];
}
export function rewardChoices(rng, count = 3, elite = false) {
  const pool = CARD_POOL.filter(c => c.rarity !== 'starter');
  const weights = { common: elite ? 35 : 60, uncommon: elite ? 45 : 32, rare: elite ? 20 : 8 };
  const chosen = [];
  while (chosen.length < count) {
    const total = pool.reduce((s, c) => s + weights[c.rarity], 0);
    let roll = rng() * total, card = pool[0];
    for (const c of pool) { roll -= weights[c.rarity]; if (roll <= 0) { card = c; break; } }
    if (!chosen.some(c => c.id === card.id)) chosen.push(makeCard(card.id));
  }
  return chosen;
}
export function cardPrice(card) {
  return { common: 45, uncommon: 75, rare: 150, starter: 30 }[card.rarity];
}
