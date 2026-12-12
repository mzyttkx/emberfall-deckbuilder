// Enemy roster. Each foe cycles a move pattern; the next move is always shown
// as an intent so the player plans around it instead of guessing.

export const ENEMIES = {
  husk: { name: 'Cinder Husk', icon: '🧟', hp: [24, 30], moves: [
    { kind: 'attack', value: 6, label: 'Claw' }, { kind: 'attack', value: 8, label: 'Lunge' },
    { kind: 'block', value: 7, label: 'Curl Up' }] },
  imp: { name: 'Spark Imp', icon: '👺', hp: [18, 24], moves: [
    { kind: 'attack', value: 5, label: 'Poke' }, { kind: 'debuff', status: 'weak', value: 1, label: 'Mock' },
    { kind: 'attack', value: 7, label: 'Stab' }] },
  acolyte: { name: 'Ash Acolyte', icon: '🧙', hp: [30, 38], moves: [
    { kind: 'buff', value: 2, label: 'Chant' }, { kind: 'attack', value: 9, label: 'Hex Bolt' },
    { kind: 'block', value: 10, label: 'Ward' }, { kind: 'attack', value: 11, label: 'Hex Bolt' }] },
  hound: { name: 'Soot Hound', icon: '🐺', hp: [28, 36], moves: [
    { kind: 'attack', value: 7, label: 'Bite' }, { kind: 'attack', value: 7, label: 'Bite' },
    { kind: 'attack', value: 12, label: 'Maul' }] },
  sentinel: { name: 'Bronze Sentinel', icon: '🗿', hp: [48, 58], moves: [
    { kind: 'block', value: 12, label: 'Fortify' }, { kind: 'attack', value: 13, label: 'Slam' },
    { kind: 'debuff', status: 'vulnerable', value: 2, label: 'Mark' }, { kind: 'attack', value: 16, label: 'Crush' }] },
  wraith: { name: 'Pale Wraith', icon: '👻', hp: [36, 44], moves: [
    { kind: 'debuff', status: 'weak', value: 2, label: 'Chill' }, { kind: 'attack', value: 10, label: 'Touch' },
    { kind: 'attack', value: 14, label: 'Wail' }] },
  // Elites
  knight: { name: 'Charred Knight', icon: '♞', hp: [82, 95], elite: true, moves: [
    { kind: 'attack', value: 12, label: 'Cleave' }, { kind: 'block', value: 14, label: 'Raise Shield' },
    { kind: 'buff', value: 3, label: 'Oath' }, { kind: 'attack', value: 18, label: 'Executioner' }] },
  matriarch: { name: 'Ember Matriarch', icon: '🕷️', hp: [78, 90], elite: true, moves: [
    { kind: 'debuff', status: 'vulnerable', value: 2, label: 'Web' }, { kind: 'attack', value: 11, label: 'Fang' },
    { kind: 'attack', value: 15, label: 'Devour' }, { kind: 'block', value: 12, label: 'Silk Wall' }] },
  // Boss
  sovereign: { name: 'The Ashen Sovereign', icon: '👑', hp: [165, 165], boss: true, moves: [
    { kind: 'attack', value: 14, label: 'Scepter Blow' }, { kind: 'debuff', status: 'weak', value: 2, label: 'Decree' },
    { kind: 'block', value: 18, label: 'Throne Guard' }, { kind: 'buff', value: 3, label: 'Coronation' },
    { kind: 'attack', value: 24, label: 'Final Sentence' }] },
};

const NORMAL_FIGHTS = [
  ['husk'], ['imp', 'imp'], ['husk', 'imp'], ['hound'], ['acolyte'],
  ['husk', 'husk'], ['hound', 'imp'], ['wraith'], ['sentinel'], ['acolyte', 'imp'],
];
const ELITE_FIGHTS = [['knight'], ['matriarch']];

export function encounterFor(rng, kind, floor) {
  if (kind === 'boss') return [spawn(rng, 'sovereign', floor)];
  const table = kind === 'elite' ? ELITE_FIGHTS : NORMAL_FIGHTS;
  const ids = table[Math.floor(rng() * table.length)];
  return ids.map(id => spawn(rng, id, floor));
}

let uid = 1;
function spawn(rng, id, floor) {
  const def = ENEMIES[id];
  const scale = 1 + Math.max(0, floor - 2) * 0.06;
  const hp = Math.round((def.hp[0] + rng() * (def.hp[1] - def.hp[0])) * (def.boss ? 1 : scale));
  return {
    uid: uid++, id, name: def.name, icon: def.icon, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, strength: 0,
    status: { vulnerable: 0, weak: 0, ember: 0 },
    moves: def.moves, moveIndex: Math.floor(rng() * def.moves.length),
  };
}
export function intentOf(enemy) { return enemy.moves[enemy.moveIndex % enemy.moves.length]; }
export function intentText(enemy) {
  const move = intentOf(enemy);
  if (move.kind === 'attack') return `⚔️ ${move.value + enemy.strength}`;
  if (move.kind === 'block') return `🛡️ ${move.value}`;
  if (move.kind === 'buff') return `⬆️ Strength`;
  return move.status === 'weak' ? '⬇️ Weak' : '⬇️ Vulnerable';
}
