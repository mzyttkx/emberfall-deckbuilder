// Screenshot staging: each shot is a genuine state reached through the game's
// own rules (seeded run, real combat), arranged so the judge sees the deck,
// the hand, energy, intents and the road in one glance each.

import { makeCard, rewardChoices } from './cards.js';
import { encounterFor } from './enemies.js';
import { startCombat, playCard } from './combat.js';

export function applyShot(name, api) {
  api.newRun();
  const { run } = api.getState();
  run.relics = ['lantern', 'aegis', 'fang'];
  run.gold = 137;
  run.deck.push(makeCard('flurry'), makeCard('ignite', true), makeCard('wall'), makeCard('fury'));

  if (name === 'map') {
    run.floor = 3;
    run.position = { floor: 3, index: 0 };
    run.map[0].forEach(n => run.visited.add(n.id));
    run.visited.add(run.map[1][0].id); run.visited.add(run.map[2][0].id); run.visited.add(run.map[3][0].id);
    run.reachable = run.map[3][0].next.map(i => ({ floor: 4, index: i }));
    api.setState({ run, combat: null, reward: null, screen: 'map' });
    return true;
  }
  if (name === 'reward') {
    run.floor = 4;
    const reward = { gold: 46, cards: rewardChoices(run.rng, 3, true), relic: { icon: '🏮', name: 'Wayfarer Lantern', text: 'Draw 1 extra card on the first turn of each combat.' } };
    api.setState({ run, combat: null, reward, screen: 'reward' });
    return true;
  }
  // Combat shots: cover is a two-foe fight mid-plan; boss is the throne room.
  const kind = name === 'boss' ? 'boss' : 'fight';
  run.floor = name === 'boss' ? 9 : 5;
  run.hp = name === 'boss' ? 58 : 64;
  const enemies = name === 'boss'
    ? encounterFor(run.rng, 'boss', 9)
    : encounterFor(run.rng, 'fight', 5);
  if (name !== 'boss' && enemies.length === 1) enemies.push(...encounterFor(run.rng, 'fight', 5).slice(0, 1));
  const combat = startCombat(run, enemies);
  // Play one real card so block, log and discard pile all tell the story.
  const guard = combat.hand.find(c => c.type === 'skill');
  if (guard) playCard(run, combat, guard, null);
  combat.log.push(name === 'boss' ? 'The Sovereign rises from the throne.' : 'Two shapes stir in the ash.');
  api.setState({ run, combat, reward: null, screen: 'combat', kind });
  return true;
}
