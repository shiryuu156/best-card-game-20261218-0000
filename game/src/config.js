// EMBER COURT — configuration: the court, the combatants and every card in the deck.
// A turn-based elemental card duel: you, the Ember Knight, against Cinder Queen.
// First to 0 HP loses. Mana grows 1..10, one card drawn each turn.
export const GAME = {
  title: 'EMBER COURT',
  subtitle: 'A duel of ember and ash',
  playerName: 'Ember Knight',
  rivalName: 'Cinder Queen',
  startHp: 30,
  maxHp: 30,
  maxMana: 10,
  startHand: 4,
  maxHand: 7,
  deckSize: 30,
};

// Card kinds. Every card shows: cost (top-left gem), name, art glyph, big value,
// and one line of rules text. Damage hits the rival (through shield first),
// block absorbs damage, heal restores HP, burn ticks at the start of the
// victim's turn, draw pulls cards from your deck.
export const KIND = {
  ATTACK: 'attack',
  BLOCK: 'block',
  HEAL: 'heal',
  BURN: 'burn',
  LEECH: 'leech',
  DRAW: 'draw',
};

// glyph: the big art symbol on the card face (DejaVu-safe, no emoji font needed)
export const CARDS = {
  strike:   { id: 'strike',   name: 'Strike',     kind: KIND.ATTACK, cost: 1, damage: 3, glyph: '⚔', art: 'ember',  text: 'Deal 3 damage.' },
  heavy:    { id: 'heavy',    name: 'Heavy Blow', kind: KIND.ATTACK, cost: 3, damage: 7, glyph: '⚔', art: 'steel',  text: 'Deal 7 damage.' },
  fireball: { id: 'fireball', name: 'Fireball',   kind: KIND.BURN,   cost: 4, damage: 9, burn: 2, burnTurns: 2, glyph: '♦', art: 'fire', text: 'Deal 9 damage. Burn 2 for 2 turns.' },
  ember:    { id: 'ember',    name: 'Ember',      kind: KIND.BURN,   cost: 2, damage: 2, burn: 3, burnTurns: 2, glyph: '♦', art: 'ember',  text: 'Deal 2 damage. Burn 3 for 2 turns.' },
  guard:    { id: 'guard',    name: 'Guard',      kind: KIND.BLOCK,  cost: 1, block: 5, glyph: '◆', art: 'ward',   text: 'Gain 5 block.' },
  bulwark:  { id: 'bulwark',  name: 'Bulwark',    kind: KIND.BLOCK,  cost: 3, block: 10, glyph: '◆', art: 'steel',  text: 'Gain 10 block.' },
  mend:     { id: 'mend',     name: 'Mend',       kind: KIND.HEAL,   cost: 2, heal: 6, glyph: '✚', art: 'vital',  text: 'Restore 6 HP.' },
  leech:    { id: 'leech',    name: 'Leech',      kind: KIND.LEECH,  cost: 2, damage: 3, heal: 3, glyph: '♥', art: 'vital',  text: 'Deal 3 damage. Restore 3 HP.' },
  scout:    { id: 'scout',    name: 'Scout',      kind: KIND.DRAW,   cost: 1, draw: 2, glyph: '↻', art: 'wind',   text: 'Draw 2 cards.' },
};

// The deck list: [cardId, copies]. 30 cards, 9 distinct designs.
export const DECKLIST = [
  ['strike', 6],
  ['heavy', 3],
  ['fireball', 2],
  ['ember', 4],
  ['guard', 5],
  ['bulwark', 2],
  ['mend', 4],
  ['leech', 2],
  ['scout', 2],
];

// Art bands: CSS gradient per card art theme, so every card face has its own look.
export const ART = {
  ember: 'linear-gradient(160deg,#ff9a3c,#e2481f 55%,#7a1608)',
  fire: 'linear-gradient(160deg,#ffd166,#f2542d 50%,#8f1d04)',
  steel: 'linear-gradient(160deg,#d7dee8,#8b98a8 55%,#3d4756)',
  ward: 'linear-gradient(160deg,#7fd4ff,#2b7fd4 55%,#123a6b)',
  vital: 'linear-gradient(160deg,#a5e8a1,#3da35d 55%,#14532d)',
  wind: 'linear-gradient(160deg,#e8e3ff,#9b8cf2 55%,#4a3d99)',
};

// The rival's portrait themes per mood, and the taunts she speaks.
export const RIVAL_LINES = {
  intro: 'So. Another knight comes to warm my court.',
  hurt: 'Hmph. You burn brighter than the last one.',
  low: 'You will NOT take my throne, little ember!',
  win: 'The court is mine. Your flame is spent.',
  lose: '...Take it. The court is yours, Knight.',
};
