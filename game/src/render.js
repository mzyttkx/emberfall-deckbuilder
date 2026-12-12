// Every screen as an HTML string. Buttons carry data-action; main.js listens
// once and routes. Nothing here mutates state.

import { NODE_META } from './map.js';
import { intentText, intentOf } from './enemies.js';
import { relicById } from './relics.js';
import { cardPrice } from './cards.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function topBar(run) {
  const relics = run.relics.map(id => {
    const r = relicById(id);
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
  return `<header class="topbar">
    <div class="brand">🔥 EMBERFALL</div>
    <div class="stat hp">❤️ ${run.hp}<span class="dim">/${run.maxHp}</span></div>
    <div class="stat gold">🪙 ${run.gold}</div>
    <div class="stat">🃏 Deck ${run.deck.length}</div>
    <div class="stat">🏔️ Floor ${Math.min(run.floor + 1, 10)}/10</div>
    <div class="relics">${relics}</div>
    <button class="ghost" data-action="view-deck">View Deck</button>
  </header>`;
}

export function titleScreen(seed) {
  return `<section class="screen title-screen">
    <div class="title-flame">🔥</div>
    <h1>EMBERFALL</h1>
    <p class="subtitle">The Ashen Deck — a roguelike deckbuilder</p>
    <p class="lore">The Sovereign burned the old world and kept the ashes. Climb ten floors of
    cinder and bone, build a deck from what the fire left behind, and take the throne back —
    or join the ash.</p>
    <div class="title-rules">
      <span>⚔️ Read enemy intents</span><span>🃏 Draft your deck</span>
      <span>🏮 Collect relics</span><span>👑 Slay the Sovereign</span>
    </div>
    <button class="primary big" data-action="start">Begin the Climb</button>
    <p class="dim small">Seed ${seed} · Click cards to play · Keys 1–9 play, Space ends turn</p>
  </section>`;
}

export function mapScreen(run) {
  const rows = run.map.map((row, floor) => {
    const nodes = row.map((node, i) => {
      const meta = NODE_META[node.type];
      const reachable = run.reachable.some(r => r.floor === floor && r.index === i);
      const done = run.visited.has(node.id);
      const here = run.position && run.position.floor === floor && run.position.index === i;
      const cls = ['node', node.type, reachable ? 'reachable' : '', done ? 'done' : '', here ? 'here' : ''].join(' ');
      return `<button class="${cls}" style="left:${8 + node.x * 84}%" ${reachable ? `data-action="node" data-floor="${floor}" data-index="${i}"` : 'disabled'}
        title="${meta.label}">${meta.icon}<span>${meta.label}</span></button>`;
    }).join('');
    return `<div class="map-row" style="bottom:${4 + floor * 9.6}%">${nodes}</div>`;
  }).join('');
  const lines = [];
  run.map.forEach((row, floor) => {
    if (floor >= 9) return;
    row.forEach(node => node.next.forEach(nextIndex => {
      const target = run.map[floor + 1][nextIndex];
      lines.push(`<line x1="${8 + node.x * 84}" y1="${96 - floor * 9.6}" x2="${8 + target.x * 84}" y2="${96 - (floor + 1) * 9.6}" />`);
    }));
  });
  return `${topBar(run)}<section class="screen map-screen">
    <h2>Choose your road</h2>
    <div class="map-board">
      <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>
      ${rows}
    </div>
    <p class="dim">💀 Elites guard relics · 🔥 Campfires heal or upgrade · 🪙 Merchants sell power</p>
  </section>`;
}

export function cardHtml(card, opts = {}) {
  const playable = opts.playable !== false;
  return `<button class="card ${card.type} rarity-${card.rarity} ${playable ? '' : 'unplayable'} ${opts.selected ? 'selected' : ''}"
    ${opts.action ? `data-action="${opts.action}" data-uid="${card.uid}"` : ''} ${opts.disabled ? 'disabled' : ''}>
    <span class="cost">${card.cost}</span>
    <span class="card-name">${esc(card.name)}${card.plus ? '+' : ''}</span>
    <span class="card-icon">${card.icon}</span>
    <span class="card-type">${card.type}</span>
    <span class="card-text">${esc(card.text(card))}</span>
  </button>`;
}

function statusPips(status) {
  const pips = [];
  if (status.vulnerable > 0) pips.push(`<span class="pip vuln">Vulnerable ${status.vulnerable}</span>`);
  if (status.weak > 0) pips.push(`<span class="pip weak">Weak ${status.weak}</span>`);
  if (status.ember > 0) pips.push(`<span class="pip ember">🔥 Ember ${status.ember}</span>`);
  return pips.join('');
}

export function combatScreen(run, combat, selectedUid) {
  const enemies = combat.enemies.map(enemy => {
    const dead = enemy.hp <= 0;
    const move = intentOf(enemy);
    const floaters = combat.floaters.filter(f => f.enemyUid === enemy.uid)
      .map(f => `<span class="floater ${f.kind}">${f.text}</span>`).join('');
    return `<div class="enemy ${dead ? 'dead' : ''} ${enemy.boss ? 'boss' : ''}" data-action="target" data-uid="${enemy.uid}">
      ${dead ? '' : `<div class="intent" title="Next: ${esc(move.label)}">${intentText(enemy)}<span>${esc(move.label)}</span></div>`}
      <div class="enemy-icon">${dead ? '💨' : enemy.icon}</div>
      <div class="enemy-name">${esc(enemy.name)}</div>
      <div class="hpbar"><div class="hpfill" style="width:${Math.max(0, enemy.hp / enemy.maxHp * 100)}%"></div>
        <span>${Math.max(0, enemy.hp)}/${enemy.maxHp}${enemy.block ? ` · 🛡️${enemy.block}` : ''}${enemy.strength ? ` · 💪${enemy.strength}` : ''}</span></div>
      <div class="pips">${statusPips(enemy.status)}</div>
      ${floaters}
    </div>`;
  }).join('');
  const playerFloaters = combat.floaters.filter(f => f.enemyUid === 0)
    .map(f => `<span class="floater ${f.kind}">${f.text}</span>`).join('');
  const hand = combat.hand.map((card, i) => cardHtml(card, {
    action: 'card', playable: card.cost <= combat.energy, selected: card.uid === selectedUid,
  }).replace('class="card', `style="--i:${i};--n:${combat.hand.length}" class="card`)).join('');
  const powers = Object.entries(combat.powers).map(([id, v]) =>
    `<span class="pip power">${id === 'phoenix' ? '🦅' : id === 'embersoul' ? '🕯️' : '🗿'} ${v}</span>`).join('');
  return `${topBar(run)}<section class="screen combat-screen">
    <div class="arena">
      <div class="player">
        <div class="player-icon">🧝</div>
        <div class="enemy-name">The Ashwalker</div>
        <div class="hpbar player-hp"><div class="hpfill" style="width:${run.hp / run.maxHp * 100}%"></div>
          <span>${run.hp}/${run.maxHp}${combat.block ? ` · 🛡️${combat.block}` : ''}${combat.strength ? ` · 💪${combat.strength}` : ''}</span></div>
        <div class="pips">${statusPips({ vulnerable: run.vulnerable, weak: run.weak, ember: 0 })}${powers}</div>
        ${playerFloaters}
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="combat-log">${combat.log.slice(-3).map(esc).join('<br>')}</div>
    <div class="hand-row">
      <div class="pile">🂠<span>${combat.drawPile.length}</span><label>Draw</label></div>
      <div class="energy" title="Energy">${'⚡'.repeat(combat.energy)}<span class="dim">${combat.energy}/${combat.maxEnergy}</span></div>
      <div class="hand">${hand || '<p class="dim">No cards in hand.</p>'}</div>
      <button class="primary end-turn" data-action="end-turn">End Turn ⏭️</button>
      <div class="pile">🗑️<span>${combat.discardPile.length}</span><label>Discard</label></div>
    </div>
    ${selectedUid ? '<p class="hint">Choose a target enemy…</p>' : ''}
  </section>`;
}

export function rewardScreen(run, reward) {
  const cards = reward.cards.map(card => cardHtml(card, { action: 'reward-card' })).join('');
  const relic = reward.relic ? `<div class="relic-banner">${reward.relic.icon} Relic gained: <b>${esc(reward.relic.name)}</b> — ${esc(reward.relic.text)}</div>` : '';
  return `${topBar(run)}<section class="screen reward-screen">
    <h2>Victory! 🪙 +${reward.gold} gold</h2>
    ${relic}
    <p>Choose a card to add to your deck:</p>
    <div class="card-row">${cards}</div>
    <button class="ghost" data-action="reward-skip">Skip — keep the deck lean</button>
  </section>`;
}

export function restScreen(run) {
  const heal = Math.floor(run.maxHp * (run.relics.includes('boots') ? 0.5 : 0.3));
  return `${topBar(run)}<section class="screen rest-screen">
    <div class="big-icon">🔥</div><h2>Campfire</h2>
    <p class="lore">Embers, quiet, and a moment to breathe before the road climbs again.</p>
    <div class="choice-row">
      <button class="choice" data-action="rest-heal">😴 Rest<span>Heal ${heal} HP</span></button>
      <button class="choice" data-action="rest-upgrade">🔨 Smith<span>Upgrade a card</span></button>
    </div>
  </section>`;
}

export function upgradeScreen(run) {
  const cards = run.deck.filter(c => !c.plus).map(card => cardHtml(card, { action: 'upgrade-card' })).join('');
  return `${topBar(run)}<section class="screen"><h2>Upgrade which card?</h2>
    <div class="card-grid">${cards || '<p>Every card is already upgraded.</p>'}</div>
    <button class="ghost" data-action="back-map">Back</button></section>`;
}

export function shopScreen(run, shop) {
  const cards = shop.cards.map(card => `<div class="shop-item">${cardHtml(card, { action: 'buy-card', playable: run.gold >= cardPrice(card) })}
    <div class="price">🪙 ${cardPrice(card)}</div></div>`).join('');
  const relic = shop.relic ? `<div class="shop-item"><button class="choice" data-action="buy-relic" ${run.gold < 150 ? 'disabled' : ''}>
    ${shop.relic.icon} ${esc(shop.relic.name)}<span>${esc(shop.relic.text)}</span></button><div class="price">🪙 150</div></div>` : '';
  return `${topBar(run)}<section class="screen shop-screen">
    <h2>🪙 The Merchant of Cinders</h2>
    <p class="lore">“Everything here was someone's, once. Now it can be yours.”</p>
    <div class="card-row">${cards}${relic}</div>
    <div class="choice-row">
      <button class="choice" data-action="buy-heal" ${run.gold < 50 ? 'disabled' : ''}>🧪 Tonic<span>Heal 20 HP · 🪙50</span></button>
      <button class="choice" data-action="buy-remove" ${run.gold < 75 ? 'disabled' : ''}>✂️ Removal<span>Remove a card · 🪙75</span></button>
      <button class="primary" data-action="back-map">Leave</button>
    </div>
  </section>`;
}

export function removeScreen(run) {
  const cards = run.deck.map(card => cardHtml(card, { action: 'remove-card' })).join('');
  return `${topBar(run)}<section class="screen"><h2>Remove which card?</h2>
    <div class="card-grid">${cards}</div>
    <button class="ghost" data-action="back-shop">Back</button></section>`;
}

export function eventScreen(run, event) {
  return `${topBar(run)}<section class="screen event-screen">
    <div class="big-icon">${event.icon}</div><h2>${esc(event.title)}</h2>
    <p class="lore">${esc(event.text)}</p>
    <div class="choice-row">${event.choices.map((choice, i) =>
      `<button class="choice" data-action="event-choice" data-index="${i}">${esc(choice.label)}<span>${esc(choice.hint)}</span></button>`).join('')}
    </div>
  </section>`;
}

export function deckScreen(run) {
  const cards = run.deck.slice().sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name))
    .map(card => cardHtml(card, {})).join('');
  return `${topBar(run)}<section class="screen"><h2>Your Deck (${run.deck.length})</h2>
    <div class="card-grid">${cards}</div>
    <button class="primary" data-action="back">Back</button></section>`;
}

export function endScreen(run, won) {
  return `<section class="screen end-screen">
    <div class="big-icon">${won ? '👑' : '💀'}</div>
    <h1>${won ? 'THE THRONE IS YOURS' : 'ASHES TO ASHES'}</h1>
    <p class="lore">${won
      ? 'The Sovereign crumbles, and for the first time in a hundred years, dawn comes up grey instead of red.'
      : `You fell on floor ${run.floor + 1}. The deck scatters. The fire keeps what it catches.`}</p>
    <div class="title-rules">
      <span>🏔️ Floor ${run.floor + 1}/10</span><span>🃏 Deck of ${run.deck.length}</span>
      <span>🏮 ${run.relics.length} relics</span><span>🪙 ${run.gold} gold</span>
    </div>
    <button class="primary big" data-action="restart">Climb Again</button>
  </section>`;
}
