// EMBER COURT — rendering: turns the world into the DOM table. renderAll is the
// single entry point; it is cheap enough to call after every action.
import { ART, GAME } from './config.js';
import { SCREEN_LOSS, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';

const $ = (id) => document.getElementById(id);

function hpFill(fighter) {
  return `${Math.max(0, (fighter.hp / fighter.maxHp) * 100)}%`;
}

function valueLine(card) {
  if (card.kind === 'attack') return `${card.damage} <small>damage</small>`;
  if (card.kind === 'burn') return `${card.damage} <small>dmg + burn ${card.burn}</small>`;
  if (card.kind === 'leech') return `${card.damage} <small>dmg · heal ${card.heal}</small>`;
  if (card.kind === 'block') return `+${card.block} <small>block</small>`;
  if (card.kind === 'heal') return `+${card.heal} <small>HP</small>`;
  if (card.kind === 'draw') return `+${card.draw} <small>cards</small>`;
  return '';
}

/** Build one card element. `playable` dims it when mana is short. */
export function cardElement(card, playable, onClick) {
  const el = document.createElement('div');
  el.className = `card${playable ? '' : ' cant'}`;
  el.dataset.uid = String(card.uid);
  el.style.background = 'linear-gradient(180deg, #f7efdc, #e8dcc0)';
  el.innerHTML = `
    <div class="cost">${card.cost}</div>
    <div class="cname">${card.name}</div>
    <div class="art" style="background:${ART[card.art]}">${card.glyph}</div>
    <div class="value">${valueLine(card)}</div>
    <div class="ctext">${card.text}</div>`;
  el.addEventListener('click', () => onClick(card, el));
  return el;
}

function renderFighter(prefix, fighter, isRival) {
  $(`${prefix}-hpfill`).style.width = hpFill(fighter);
  $(`${prefix}-hptext`).textContent = `${fighter.hp} / ${fighter.maxHp} HP`;
  const block = $(`${prefix}-block`);
  block.style.display = fighter.block > 0 ? '' : 'none';
  block.textContent = `◆ Block ${fighter.block}`;
  const burn = $(`${prefix}-burn`);
  burn.style.display = fighter.burnTurns > 0 ? '' : 'none';
  burn.textContent = `♦ Burn ${fighter.burnDmg} × ${fighter.burnTurns}`;
  $(`${prefix}-deck`).textContent = `▤ Deck ${fighter.deck.length} · Discard ${fighter.discard.length}`;
}

function renderMana(world) {
  const row = $('manarow');
  row.innerHTML = '';
  const label = document.createElement('span');
  label.textContent = `Mana ${world.player.mana}/${world.player.maxMana}`;
  row.appendChild(label);
  for (let i = 0; i < GAME.maxMana; i += 1) {
    const pip = document.createElement('span');
    pip.className = `pip${i < world.player.mana ? ' on' : ''}`;
    pip.textContent = '◆';
    row.appendChild(pip);
  }
}

function renderRivalHand(world) {
  const box = $('rival-hand');
  box.innerHTML = '';
  const shown = Math.min(world.rival.hand.length, 7);
  for (let i = 0; i < shown; i += 1) {
    const back = document.createElement('div');
    back.className = 'cardback';
    box.appendChild(back);
  }
  const count = document.createElement('span');
  count.className = 'count';
  count.textContent = `× ${world.rival.hand.length}`;
  box.appendChild(count);
}

function renderLog(world) {
  const box = $('log');
  box.innerHTML = '';
  for (const line of world.log.slice(0, 18)) {
    const div = document.createElement('div');
    div.textContent = line;
    box.appendChild(div);
  }
}

function renderPlayed(world) {
  const box = $('played');
  box.innerHTML = '';
  const last = world.lastPlay;
  if (!last) return;
  const label = document.createElement('div');
  label.className = 'label';
  label.textContent = `${last.by} played`;
  const card = cardElement(last.card, true, () => {});
  card.style.pointerEvents = 'none';
  box.appendChild(label);
  box.appendChild(card);
}

function renderFloaters(world, stage) {
  const now = Date.now();
  world.floaters = world.floaters.filter((f) => now - f.at < 1200);
  for (const f of world.floaters) {
    if (f.shown) continue;
    f.shown = true;
    const el = document.createElement('div');
    el.className = `floater ${f.tone}`;
    el.textContent = f.text;
    // Rival floaters land near the top fighter, player floaters near the bottom.
    el.style.left = '50%';
    el.style.top = f.who === 'rival' ? '18%' : '82%';
    stage.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }
}

function readWins() {
  try { return Number(localStorage.getItem('ember-court-wins') || 0); }
  catch { return 0; }
}

function statsHtml(world) {
  return `
    <div class="s"><b>${world.turn}</b>turns</div>
    <div class="s"><b>${world.stats.damageDealt}</b>damage dealt</div>
    <div class="s"><b>${world.stats.cardsPlayed}</b>cards played</div>
    <div class="s"><b>${world.player.hp}</b>HP left</div>`;
}

/** Draw the whole table from `world`. `onCard` handles hand clicks. */
export function renderAll(world, onCard) {
  $('stat-turn').textContent = String(Math.max(1, world.turn));
  $('stat-dmg').textContent = String(world.stats.damageDealt);
  $('stat-cards').textContent = String(world.stats.cardsPlayed);
  const wins = readWins();
  $('stat-wins').textContent = String(wins);
  $('best-line').textContent = wins > 0
    ? `You have taken the court ${wins} time${wins === 1 ? '' : 's'} before — the Queen remembers.`
    : 'No victories yet. The Queen waits.';

  renderFighter('rival', world.rival, true);
  renderFighter('player', world.player, false);
  $('rival-line').textContent = world.rivalLine || '';
  $('rival-name').textContent = world.rival.name;
  $('player-name').textContent = world.player.name;
  renderMana(world);
  renderRivalHand(world);
  renderLog(world);
  renderPlayed(world);
  renderFloaters(world, $('stage'));

  const hand = $('hand');
  hand.innerHTML = '';
  const myTurn = world.screen === SCREEN_PLAY && world.phase === 'player';
  for (const card of world.player.hand) {
    const playable = myTurn && world.player.mana >= card.cost;
    hand.appendChild(cardElement(card, playable, onCard));
  }

  const endBtn = $('endturn');
  endBtn.disabled = !myTurn;
  $('hint').textContent = world.screen === SCREEN_PLAY
    ? (myTurn ? 'Your turn — play cards, then end it.' : 'Cinder Queen is plotting…')
    : 'Press Enter the court to begin.';

  // Overlays: exactly one visible.
  $('title-screen').classList.toggle('hidden', world.screen !== SCREEN_TITLE);
  $('win-screen').classList.toggle('hidden', world.screen !== SCREEN_WIN);
  $('loss-screen').classList.toggle('hidden', world.screen !== SCREEN_LOSS);
  if (world.screen === SCREEN_WIN) {
    $('win-stats').innerHTML = statsHtml(world);
    $('win-quote').textContent = `"${world.rivalLine}" — Cinder Queen`;
    if (!world.winRecorded) {
      world.winRecorded = true;
      const total = readWins() + 1;
      try { localStorage.setItem('ember-court-wins', String(total)); } catch { /* private mode */ }
      $('stat-wins').textContent = String(total);
    }
  }
  if (world.screen === SCREEN_LOSS) {
    $('loss-stats').innerHTML = statsHtml(world);
    $('loss-quote').textContent = `"${world.rivalLine}" — Cinder Queen`;
  }
  $('status').textContent = world.screen === SCREEN_PLAY
    ? `Turn ${world.turn}. You have ${world.player.hp} HP, ${world.player.mana} mana. The Queen has ${world.rival.hp} HP.`
    : world.screen;
}

/** Flash a big banner across the table for a moment. */
export function showBanner(text, ms = 1100) {
  const b = $('turnbanner');
  b.textContent = text;
  b.classList.add('show');
  setTimeout(() => b.classList.remove('show'), ms);
}
