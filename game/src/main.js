// Emberfall: run state and screen routing. Combat rules live in combat.js,
// screens in render.js; this file owns the climb between them.

import { makeRng, randInt } from './random.js';
import { starterDeck, rewardChoices, cardPrice } from './cards.js';
import { encounterFor } from './enemies.js';
import { generateMap } from './map.js';
import { rollRelic } from './relics.js';
import { startCombat, playCard, endPlayerTurn } from './combat.js';
import * as view from './render.js';
import { sound } from './audio.js';
import { applyShot } from './shots.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);

let screen = 'title';
let run = null, combat = null, reward = null, shop = null, event = null;
let selectedUid = null, returnScreen = 'map', currentNodeKind = 'fight';

function newRun() {
  const rng = makeRng(seed);
  run = {
    rng, hp: 72, maxHp: 72, gold: 99, deck: starterDeck(), relics: [],
    map: generateMap(rng), floor: -1, position: null, visited: new Set(),
    reachable: [], vulnerable: 0, weak: 0,
  };
  run.reachable = run.map[0].map((node, index) => ({ floor: 0, index }));
  screen = 'map';
}

function render() {
  const html = {
    title: () => view.titleScreen(seed),
    map: () => view.mapScreen(run),
    combat: () => view.combatScreen(run, combat, selectedUid),
    reward: () => view.rewardScreen(run, reward),
    rest: () => view.restScreen(run),
    upgrade: () => view.upgradeScreen(run),
    shop: () => view.shopScreen(run, shop),
    remove: () => view.removeScreen(run),
    event: () => view.eventScreen(run, event),
    deck: () => view.deckScreen(run),
    end: () => view.endScreen(run, run.won),
  }[screen]();
  app.innerHTML = html;
  status.textContent = `Emberfall — ${screen} screen`;
}

function enterNode(floor, index) {
  const node = run.map[floor][index];
  run.floor = floor;
  run.position = { floor, index };
  run.visited.add(node.id);
  run.reachable = floor >= 9 ? [] : node.next.map(i => ({ floor: floor + 1, index: i }));
  currentNodeKind = node.type;
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    run.vulnerable = 0; run.weak = 0;
    combat = startCombat(run, encounterFor(run.rng, node.type, floor));
    selectedUid = null;
    screen = 'combat';
    sound('turn');
  } else if (node.type === 'rest') screen = 'rest';
  else if (node.type === 'shop') { shop = makeShop(); screen = 'shop'; }
  else { event = makeEvent(); screen = 'event'; }
  render();
}

function makeShop() {
  return { cards: rewardChoices(run.rng, 3), relic: rollRelic(run.rng, run.relics) };
}

const EVENTS = [
  { icon: '⛲', title: 'The Ember Fountain', text: 'A fountain of slow fire. It smells of cinnamon and old victories.',
    choices: [
      { label: 'Drink deep', hint: 'Heal 18 HP', apply: () => { run.hp = Math.min(run.maxHp, run.hp + 18); } },
      { label: 'Fill a flask', hint: 'Gain 60 gold', apply: () => { run.gold += 60; } },
    ] },
  { icon: '🗡️', title: 'A Sword in the Ash', text: 'A blade stands upright in a mound of ash, humming faintly. It wants a hand.',
    choices: [
      { label: 'Take it', hint: 'Lose 8 HP, gain a rare card', apply: () => { run.hp = Math.max(1, run.hp - 8); run.deck.push(rewardChoices(run.rng, 3, true)[0]); } },
      { label: 'Leave it', hint: 'Gain 30 gold', apply: () => { run.gold += 30; } },
    ] },
  { icon: '🎲', title: 'The Gambler Ghost', text: '“One roll,” whispers the ghost, rattling dice made of knucklebones. “Double or ash.”',
    choices: [
      { label: 'Roll (50 gold)', hint: '50%: win 120 gold', apply: () => { if (run.gold >= 50) { run.gold -= 50; if (run.rng() < 0.5) run.gold += 120; } } },
      { label: 'Walk away', hint: 'Nothing happens', apply: () => {} },
    ] },
];
function makeEvent() { return EVENTS[Math.floor(run.rng() * EVENTS.length)]; }

function afterCombat() {
  if (!combat.won) { run.won = false; screen = 'end'; sound('lose'); render(); return; }
  sound('win');
  if (currentNodeKind === 'boss') { run.won = true; screen = 'end'; render(); return; }
  let gold = randInt(run.rng, 12, 24) + (currentNodeKind === 'elite' ? 25 : 0);
  if (run.relics.includes('purse')) gold = Math.floor(gold * 1.4);
  run.gold += gold;
  if (run.relics.includes('vial')) run.hp = Math.min(run.maxHp, run.hp + 4);
  let relic = null;
  if (currentNodeKind === 'elite') {
    relic = rollRelic(run.rng, run.relics);
    if (relic) gainRelic(relic);
  }
  reward = { gold, cards: rewardChoices(run.rng, 3, currentNodeKind === 'elite'), relic };
  screen = 'reward';
  render();
}

function gainRelic(relic) {
  run.relics.push(relic.id);
  if (relic.id === 'heart') { run.maxHp += 12; run.hp += 12; }
}

function tryPlayCard(card) {
  if (card.cost > combat.energy) return;
  const alive = combat.enemies.filter(e => e.hp > 0);
  if (card.target === 'enemy' && alive.length > 1) {
    selectedUid = selectedUid === card.uid ? null : card.uid;
    render();
    return;
  }
  const target = card.target === 'enemy' ? alive[0] : null;
  resolvePlay(card, target);
}

function resolvePlay(card, target) {
  const hpBefore = run.hp;
  if (playCard(run, combat, card, target)) {
    sound(card.type === 'attack' ? 'hit' : 'card');
    if (run.hp < hpBefore) sound('hurt');
  }
  selectedUid = null;
  if (combat.over) afterCombat(); else render();
}

const actions = {
  start: () => { newRun(); sound('coin'); render(); },
  restart: () => { location.search = ''; },
  node: el => enterNode(Number(el.dataset.floor), Number(el.dataset.index)),
  card: el => {
    const card = combat.hand.find(c => c.uid === Number(el.dataset.uid));
    if (card) tryPlayCard(card);
  },
  target: el => {
    if (!selectedUid) return;
    const card = combat.hand.find(c => c.uid === selectedUid);
    const enemy = combat.enemies.find(e => e.uid === Number(el.dataset.uid) && e.hp > 0);
    if (card && enemy) resolvePlay(card, enemy);
  },
  'end-turn': () => {
    sound('turn');
    endPlayerTurn(run, combat);
    selectedUid = null;
    if (combat.over) afterCombat(); else render();
  },
  'reward-card': el => {
    const card = reward.cards.find(c => c.uid === Number(el.dataset.uid));
    if (card) run.deck.push(card);
    screen = 'map'; render();
  },
  'reward-skip': () => { screen = 'map'; render(); },
  'rest-heal': () => {
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * (run.relics.includes('boots') ? 0.5 : 0.3)));
    screen = 'map'; render();
  },
  'rest-upgrade': () => { screen = 'upgrade'; render(); },
  'upgrade-card': el => {
    const card = run.deck.find(c => c.uid === Number(el.dataset.uid));
    if (card) card.plus = true;
    screen = 'map'; render();
  },
  'buy-card': el => {
    const card = shop.cards.find(c => c.uid === Number(el.dataset.uid));
    if (card && run.gold >= cardPrice(card)) {
      run.gold -= cardPrice(card);
      run.deck.push(card);
      shop.cards = shop.cards.filter(c => c.uid !== card.uid);
      sound('coin');
    }
    render();
  },
  'buy-relic': () => {
    if (shop.relic && run.gold >= 150) { run.gold -= 150; gainRelic(shop.relic); shop.relic = null; sound('coin'); }
    render();
  },
  'buy-heal': () => {
    if (run.gold >= 50) { run.gold -= 50; run.hp = Math.min(run.maxHp, run.hp + 20); }
    render();
  },
  'buy-remove': () => { screen = 'remove'; render(); },
  'remove-card': el => {
    if (run.gold >= 75) {
      run.gold -= 75;
      run.deck = run.deck.filter(c => c.uid !== Number(el.dataset.uid));
    }
    screen = 'shop'; render();
  },
  'event-choice': el => {
    event.choices[Number(el.dataset.index)].apply();
    screen = 'map'; render();
  },
  'view-deck': () => { returnScreen = screen; screen = 'deck'; render(); },
  back: () => { screen = returnScreen; render(); },
  'back-map': () => { screen = 'map'; render(); },
  'back-shop': () => { screen = 'shop'; render(); },
};

app.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (el && actions[el.dataset.action]) actions[el.dataset.action](el);
});
document.addEventListener('keydown', e => {
  if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { actions.start(); return; }
  if (screen !== 'combat') return;
  if (e.key === ' ') { e.preventDefault(); actions['end-turn'](); }
  const index = Number(e.key) - 1;
  if (index >= 0 && combat.hand[index]) tryPlayCard(combat.hand[index]);
});

// Screenshot staging (?shot=cover|map|reward|boss) builds a real mid-run state.
const shot = params.get('shot');
if (shot) {
  const staged = applyShot(shot, { newRun, enterNode, getState: () => ({ run, combat, reward, screen }),
    setState: s => { run = s.run; combat = s.combat; reward = s.reward; screen = s.screen; currentNodeKind = s.kind || currentNodeKind; } });
  if (!staged) render(); else render();
} else {
  render();
}
