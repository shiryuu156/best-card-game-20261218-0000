// EMBER COURT — the world: decks, hands, turns, damage, burn, fatigue and the
// rival's brain. Pure rules, no DOM: render.js draws whatever this holds, and
// shots.js stages screenshot scenes by driving these same functions.
import { CARDS, DECKLIST, GAME } from './config.js';
import { shuffle } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSS = 'loss';
export const PHASE_PLAYER = 'player';
export const PHASE_RIVAL = 'rival';
export const PHASE_OVER = 'over';

let uidCounter = 1;

function makeCardInstance(cardId) {
  const def = CARDS[cardId];
  return { uid: uidCounter, ...def };
}

function buildDeck(rand) {
  const list = [];
  for (const [id, count] of DECKLIST) {
    for (let i = 0; i < count; i += 1) list.push(id);
  }
  uidCounter = 1;
  return shuffle(list, rand).map(makeCardInstance);
}

function makeFighter(name, isRival, rand) {
  return {
    name,
    isRival,
    hp: GAME.startHp,
    maxHp: GAME.maxHp,
    block: 0,
    burnDmg: 0,
    burnTurns: 0,
    fatigue: 0,
    deck: buildDeck(rand),
    hand: [],
    discard: [],
    mana: 0,
    maxMana: 0,
  };
}

/** A fresh duel. `rand` seeds both decks. */
export function createWorld(rand) {
  const world = {
    rand,
    screen: SCREEN_TITLE,
    phase: PHASE_PLAYER,
    turn: 0,
    player: makeFighter(GAME.playerName, false, rand),
    rival: makeFighter(GAME.rivalName, true, rand),
    log: [],
    stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, turnsPlayed: 0, heals: 0, blocks: 0 },
    lastPlay: null, // { by, card, at } — the card just played, for the centre stage
    floaters: [], // { text, tone, at } — floating damage numbers, drawn by render
    rivalLine: '',
    winner: null,
  };
  return world;
}

export function log(world, text) {
  world.log.unshift(text);
  if (world.log.length > 40) world.log.length = 40;
}

/** Draw `n` cards for `fighter`; an empty deck deals growing fatigue instead. */
export function drawCards(world, fighter, n) {
  for (let i = 0; i < n; i += 1) {
    if (fighter.hand.length >= GAME.maxHand) {
      log(world, `${fighter.name}'s hand is full — a card burns away.`);
      continue;
    }
    if (fighter.deck.length === 0) {
      if (fighter.discard.length === 0) {
        fighter.fatigue += 1;
        hurt(world, fighter, fighter.fatigue, 'fatigue');
        log(world, `${fighter.name} has no cards left — fatigue ${fighter.fatigue}!`);
        continue;
      }
      fighter.deck = shuffle(fighter.discard, world.rand);
      fighter.discard = [];
      log(world, `${fighter.name} reshuffles the discard pile.`);
    }
    fighter.hand.push(fighter.deck.pop());
  }
}

/** Damage after block. Returns the HP actually lost. */
export function hurt(world, fighter, amount, source) {
  let left = amount;
  if (fighter.block > 0) {
    const absorbed = Math.min(fighter.block, left);
    fighter.block -= absorbed;
    left -= absorbed;
    if (absorbed > 0) log(world, `${fighter.name}'s block absorbs ${absorbed}.`);
  }
  if (left > 0) {
    fighter.hp = Math.max(0, fighter.hp - left);
    if (fighter.isRival) world.stats.damageDealt += left;
    else world.stats.damageTaken += left;
  }
  world.floaters.push({ text: `-${left}`, tone: fighter.isRival ? 'hurt' : 'pain', at: Date.now(), who: fighter.isRival ? 'rival' : 'player' });
  if (fighter.hp <= 0) endDuel(world, fighter.isRival ? 'player' : 'rival');
  return left;
}

function heal(world, fighter, amount) {
  const real = Math.min(amount, fighter.maxHp - fighter.hp);
  fighter.hp += real;
  if (!fighter.isRival) world.stats.heals += real;
  if (real > 0) world.floaters.push({ text: `+${real}`, tone: 'heal', at: Date.now(), who: fighter.isRival ? 'rival' : 'player' });
  return real;
}

function gainBlock(world, fighter, amount) {
  fighter.block += amount;
  if (!fighter.isRival) world.stats.blocks += amount;
}

function applyBurn(world, fighter, dmg, turns) {
  fighter.burnDmg = Math.max(fighter.burnDmg, dmg);
  fighter.burnTurns = Math.max(fighter.burnTurns, turns);
}

/** Start a fresh duel from the title screen. */
export function startDuel(world) {
  const fresh = createWorld(world.rand);
  Object.assign(world, fresh);
  world.screen = SCREEN_PLAY;
  world.phase = PHASE_PLAYER;
  world.turn = 1;
  world.player.maxMana = 1;
  world.player.mana = 1;
  drawCards(world, world.player, GAME.startHand);
  drawCards(world, world.rival, GAME.startHand);
  world.rivalLine = 'So. Another knight comes to warm my court.';
  log(world, 'The duel begins. Your move, Knight.');
  log(world, 'Mana 1 · draw 4 cards · first to 0 HP loses.');
}

/** Begin a fighter's turn: burn ticks, mana refills, one card drawn. */
export function startTurn(world, fighter) {
  if (fighter.burnTurns > 0) {
    const dmg = fighter.burnDmg;
    fighter.burnTurns -= 1;
    if (fighter.burnTurns === 0) fighter.burnDmg = 0;
    log(world, `${fighter.name} burns for ${dmg}.`);
    hurt(world, fighter, dmg, 'burn');
    if (world.phase === PHASE_OVER) return;
  }
  fighter.maxMana = Math.min(GAME.maxMana, fighter.maxMana + 1);
  fighter.mana = fighter.maxMana;
  drawCards(world, fighter, 1);
}

/** Can `fighter` afford and play `card` right now? */
export function canPlay(world, fighter, card) {
  return world.phase === (fighter.isRival ? PHASE_RIVAL : PHASE_PLAYER)
    && world.screen === SCREEN_PLAY
    && fighter.mana >= card.cost;
}

/** Play a card from `fighter`'s hand. Returns true when it resolved. */
export function playCard(world, fighter, cardUid) {
  const index = fighter.hand.findIndex((c) => c.uid === cardUid);
  if (index === -1) return false;
  const card = fighter.hand[index];
  if (!canPlay(world, fighter, card)) return false;
  fighter.hand.splice(index, 1);
  fighter.discard.push(card);
  fighter.mana -= card.cost;
  world.stats.cardsPlayed += 1;
  world.lastPlay = { by: fighter.name, card, at: Date.now() };
  const foe = fighter.isRival ? world.player : world.rival;

  switch (card.kind) {
    case 'attack':
      log(world, `${fighter.name} plays ${card.name} — ${card.damage} damage!`);
      hurt(world, foe, card.damage, card.id);
      break;
    case 'burn':
      log(world, `${fighter.name} plays ${card.name} — ${card.damage} damage, burn ${card.burn}!`);
      hurt(world, foe, card.damage, card.id);
      if (foe.hp > 0) applyBurn(world, foe, card.burn, card.burnTurns);
      break;
    case 'leech':
      log(world, `${fighter.name} plays ${card.name} — ${card.damage} damage, heals ${card.heal}.`);
      hurt(world, foe, card.damage, card.id);
      if (fighter.hp > 0) heal(world, fighter, card.heal);
      break;
    case 'block':
      gainBlock(world, fighter, card.block);
      log(world, `${fighter.name} plays ${card.name} — +${card.block} block.`);
      break;
    case 'heal': {
      const got = heal(world, fighter, card.heal);
      log(world, `${fighter.name} plays ${card.name} — restores ${got} HP.`);
      break;
    }
    case 'draw':
      log(world, `${fighter.name} plays ${card.name} — draws ${card.draw}.`);
      drawCards(world, fighter, card.draw);
      break;
    default:
      break;
  }
  return true;
}

/** End the player's turn; the rival answers, then a new player turn begins. */
export function endPlayerTurn(world) {
  if (world.phase !== PHASE_PLAYER || world.screen !== SCREEN_PLAY) return false;
  world.phase = PHASE_RIVAL;
  world.stats.turnsPlayed += 1;
  log(world, '— Your turn ends. Cinder Queen plots… —');
  return true;
}

/** One rival move: pick her best affordable card and play it, or null to pass. */
export function rivalMove(world) {
  const rival = world.rival;
  const player = world.player;
  const playable = rival.hand.filter((c) => c.cost <= rival.mana);
  if (playable.length === 0) return null;
  const score = (c) => {
    if (c.kind === 'heal') return rival.hp <= 14 ? 30 + c.heal : 3;
    if (c.kind === 'block') return rival.hp <= 10 ? 12 + c.block : 5 + c.block * 0.5;
    if (c.kind === 'draw') return rival.hand.length <= 2 ? 10 : 2;
    if (c.kind === 'leech') return 15 + c.damage + (rival.hp < rival.maxHp ? c.heal : 0);
    if (c.kind === 'burn') return 13 + c.damage + c.burn * 2;
    return 10 + c.damage * 1.5; // plain attack
  };
  playable.sort((a, b) => score(b) - score(a));
  const choice = playable[0];
  playCard(world, rival, choice.uid);
  return choice;
}

/** Finish the rival's turn and open the next player turn. */
export function endRivalTurn(world) {
  if (world.phase !== PHASE_RIVAL) return;
  world.turn += 1;
  world.phase = PHASE_PLAYER;
  startTurn(world, world.player);
  if (world.phase !== PHASE_OVER) log(world, `Turn ${world.turn} — ${world.player.mana} mana. Your move.`);
}

function endDuel(world, winner) {
  world.phase = PHASE_OVER;
  world.winner = winner;
  world.screen = winner === 'player' ? SCREEN_WIN : SCREEN_LOSS;
  world.rivalLine = winner === 'player'
    ? '...Take it. The court is yours, Knight.'
    : 'The court is mine. Your flame is spent.';
  log(world, winner === 'player'
    ? 'VICTORY — Cinder Queen falls. The Ember Court is yours!'
    : 'DEFEAT — the Queen keeps her throne. Your flame is spent.');
}
