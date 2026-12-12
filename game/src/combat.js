// Combat rules, free of the DOM: main.js renders what this returns.
// Damage order: base + Strength, Weak shaves a quarter, Vulnerable adds half,
// Block soaks what is left. Ember ticks at the start of the victim's turn.

import { shuffle } from './random.js';
import { intentOf } from './enemies.js';

export function startCombat(run, enemies) {
  const combat = {
    enemies, turn: 0, energy: 0, maxEnergy: 3, block: 0, strength: 0,
    powers: {}, drawPile: shuffle(run.rng, run.deck), hand: [], discardPile: [], exhaustPile: [],
    log: [], floaters: [], firstAttackUsed: false, over: false, won: false,
  };
  if (run.relics.includes('aegis')) combat.block += 8;
  if (run.relics.includes('fang')) combat.strength += 1;
  if (run.relics.includes('crown')) { combat.strength += 2; run.hp = Math.max(1, run.hp - 4); }
  beginPlayerTurn(run, combat, true);
  return combat;
}

export function beginPlayerTurn(run, combat, first = false) {
  combat.turn++;
  if (!combat.powers.bulwark) combat.block = first ? combat.block : 0;
  combat.energy = combat.maxEnergy + (first && run.relics.includes('battery') ? 1 : 0);
  if (combat.powers.phoenix) combat.block += combat.powers.phoenix;
  if (combat.powers.embersoul) {
    const alive = combat.enemies.filter(e => e.hp > 0);
    if (alive.length) applyStatus(alive[Math.floor(run.rng() * alive.length)], 'ember', combat.powers.embersoul);
  }
  const drawCount = 5 + (first && run.relics.includes('lantern') ? 1 : 0);
  drawCards(run, combat, drawCount);
  combat.log.push(`— Turn ${combat.turn} —`);
}

export function drawCards(run, combat, count) {
  for (let i = 0; i < count; i++) {
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = shuffle(run.rng, combat.discardPile);
      combat.discardPile = [];
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

export function playCard(run, combat, card, target) {
  if (combat.over || card.cost > combat.energy) return false;
  combat.energy -= card.cost;
  combat.hand = combat.hand.filter(c => c.uid !== card.uid);
  const helpers = makeHelpers(run, combat, card);
  card.play(card, target, helpers);
  combat.log.push(`Played ${card.name}${card.plus ? '+' : ''}.`);
  if (card.type === 'power' || card.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  checkEnd(run, combat);
  return true;
}

function makeHelpers(run, combat, card) {
  const hit = (enemy, base, raw = false) => {
    if (!enemy || enemy.hp <= 0) return;
    let dmg = raw ? base : base + combat.strength;
    if (run.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (run.relics.includes('mirror') && card.type === 'attack' && !combat.firstAttackUsed) dmg *= 2;
    if (card.type === 'attack') combat.firstAttackUsed = true;
    if (enemy.status.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
    const soaked = Math.min(enemy.block, dmg);
    enemy.block -= soaked;
    const dealt = dmg - soaked;
    enemy.hp -= dealt;
    combat.floaters.push({ enemyUid: enemy.uid, text: dealt > 0 ? `-${dealt}` : 'Blocked', kind: 'damage' });
    if (enemy.hp <= 0) combat.log.push(`${enemy.name} crumbles to ash.`);
  };
  return {
    hit,
    hitAll: base => combat.enemies.filter(e => e.hp > 0).forEach(e => hit(e, base)),
    guard: amount => { combat.block += amount; combat.floaters.push({ enemyUid: 0, text: `+${amount} 🛡️`, kind: 'block' }); },
    drawCards: count => drawCards(run, combat, count),
    gainEnergy: amount => { combat.energy += amount; },
    heal: amount => { run.hp = Math.min(run.maxHp, run.hp + amount); combat.floaters.push({ enemyUid: 0, text: `+${amount} HP`, kind: 'heal' }); },
    apply: (enemy, status, amount) => { if (enemy && enemy.hp > 0) applyStatus(enemy, status, amount); },
    applyAll: (status, amount) => combat.enemies.filter(e => e.hp > 0).forEach(e => applyStatus(e, status, amount)),
    addPower: (id, amount) => { combat.powers[id] = (combat.powers[id] || 0) + amount; },
    addStrength: amount => { combat.strength += amount; },
  };
}

function applyStatus(enemy, status, amount) { enemy.status[status] += amount; }

export function endPlayerTurn(run, combat) {
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    // Ember burns before the foe can act.
    if (enemy.status.ember > 0) {
      enemy.hp -= enemy.status.ember;
      combat.floaters.push({ enemyUid: enemy.uid, text: `🔥 -${enemy.status.ember}`, kind: 'ember' });
      enemy.status.ember = Math.max(0, enemy.status.ember - 1);
      if (enemy.hp <= 0) { combat.log.push(`${enemy.name} burns away.`); continue; }
    }
    enemy.block = 0;
    const move = intentOf(enemy);
    enemy.moveIndex++;
    if (move.kind === 'attack') {
      let dmg = move.value + enemy.strength;
      if (enemy.status.weak > 0) dmg = Math.floor(dmg * 0.75);
      if (run.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
      const soaked = Math.min(combat.block, dmg);
      combat.block -= soaked;
      const dealt = dmg - soaked;
      run.hp -= dealt;
      combat.floaters.push({ enemyUid: 0, text: dealt > 0 ? `-${dealt}` : 'Blocked', kind: 'damage' });
      combat.log.push(`${enemy.name} uses ${move.label} for ${dealt}.`);
    } else if (move.kind === 'block') {
      enemy.block += move.value;
      combat.log.push(`${enemy.name} gains ${move.value} Block.`);
    } else if (move.kind === 'buff') {
      enemy.strength += move.value;
      combat.log.push(`${enemy.name} grows stronger.`);
    } else if (move.status === 'weak') {
      run.weak += move.value;
      combat.log.push(`${enemy.name} weakens you.`);
    } else {
      run.vulnerable += move.value;
      combat.log.push(`${enemy.name} leaves you Vulnerable.`);
    }
    if (enemy.status.vulnerable > 0) enemy.status.vulnerable--;
    if (enemy.status.weak > 0) enemy.status.weak--;
    if (run.hp <= 0) break;
  }
  if (run.vulnerable > 0) run.vulnerable--;
  if (run.weak > 0) run.weak--;
  checkEnd(run, combat);
  if (!combat.over) beginPlayerTurn(run, combat);
}

function checkEnd(run, combat) {
  if (run.hp <= 0) { run.hp = 0; combat.over = true; combat.won = false; }
  else if (combat.enemies.every(e => e.hp <= 0)) { combat.over = true; combat.won = true; }
}
