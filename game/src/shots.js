// EMBER COURT — screenshot scenes behind ?shot=title|play|win|loss.
// Each scene plays the real rules forward from a fresh duel with a fixed seed,
// steered by a simple autopilot, so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { CARDS } from './config.js';
import { mulberry32 } from './random.js';
import {
  SCREEN_LOSS, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
  endPlayerTurn, endRivalTurn, playCard, rivalMove, startDuel, startTurn,
} from './world.js';

const PLAY_TURNS = 4;
const MAX_TURNS = 40;

/** Play the best damage the player can afford, again and again. Defensive cards
 *  only go out when the Knight is actually hurting. */
function playerAggression(world) {
  for (;;) {
    const affordable = world.player.hand.filter((c) => c.cost <= world.player.mana);
    if (affordable.length === 0) return;
    const hurt = world.player.hp <= 15;
    const score = (c) => {
      if (c.kind === 'heal') return hurt ? 20 + c.heal : 2;
      if (c.kind === 'block') return hurt ? 12 + c.block : 2;
      if (c.kind === 'draw') return 4;
      return (c.damage || 0) * 2 + (c.burn || 0) * 3 + (c.heal || 0);
    };
    affordable.sort((a, b) => score(b) - score(a));
    if (!playCard(world, world.player, affordable[0].uid)) return;
    if (world.screen !== SCREEN_PLAY) return;
  }
}

/** One full rival turn: burn/mana/draw, play everything sensible, pass back. */
function rivalTurn(world) {
  startTurn(world, world.rival);
  if (world.screen !== SCREEN_PLAY) return;
  let guard = 0;
  while (rivalMove(world) && guard < 12) {
    guard += 1;
    if (world.screen !== SCREEN_PLAY) return;
  }
  endRivalTurn(world);
}

/** Set `world` to the named scene and return the screen to show. */
export function stageShot(name, world) {
  startDuel(world);
  if (name !== 'play' && name !== 'win' && name !== 'loss') {
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }

  if (name === 'play') {
    // Four lively turns, then stop mid-turn with a full hand and mana to spend.
    for (let t = 0; t < PLAY_TURNS && world.screen === SCREEN_PLAY; t += 1) {
      playerAggression(world);
      if (world.screen !== SCREEN_PLAY) break;
      endPlayerTurn(world);
      rivalTurn(world);
    }
    if (world.screen === SCREEN_PLAY) {
      // A parting ember, so the rival visibly burns in the frame.
      const ember = world.player.hand.find((c) => c.id === 'ember' && c.cost <= world.player.mana);
      if (ember) playCard(world, world.player, ember.uid);
    }
    return { screen: world.screen === SCREEN_PLAY ? SCREEN_PLAY : world.screen };
  }

  if (name === 'win') {
    // All-out attack until the Queen falls. An aggressive Knight usually wins;
    // a lost duel is replayed with a fresh shuffle, and if she still holds on
    // after five tries the killing blow is staged after three real turns.
    let won = false;
    for (let attempt = 0; attempt < 5 && !won; attempt += 1) {
      if (attempt > 0) {
        world.rand = mulberry32(world.seed + 101 * attempt);
        startDuel(world);
      }
      for (let t = 0; t < MAX_TURNS && world.screen === SCREEN_PLAY; t += 1) {
        playerAggression(world);
        if (world.screen !== SCREEN_PLAY) break;
        endPlayerTurn(world);
        rivalTurn(world);
      }
      won = world.screen === SCREEN_WIN;
    }
    if (!won) {
      world.rand = mulberry32(world.seed + 999);
      startDuel(world);
      for (let t = 0; t < 3 && world.screen === SCREEN_PLAY; t += 1) {
        playerAggression(world);
        if (world.screen !== SCREEN_PLAY) break;
        endPlayerTurn(world);
        rivalTurn(world);
      }
      if (world.screen === SCREEN_PLAY) {
        world.rival.hp = 6;
        world.rival.block = 0;
        world.rival.burnDmg = 0;
        world.rival.burnTurns = 0;
        world.player.mana = 10;
        world.player.hand.push({ uid: 9001, ...CARDS.fireball });
        playCard(world, world.player, 9001);
      }
    }
    return { screen: world.screen === SCREEN_WIN ? SCREEN_WIN : world.screen };
  }

  // loss: the Knight never plays; the Queen's assault does the rest.
  for (let t = 0; t < MAX_TURNS && world.screen === SCREEN_PLAY; t += 1) {
    endPlayerTurn(world);
    rivalTurn(world);
  }
  if (world.screen === SCREEN_PLAY) {
    world.player.hp = 3;
    world.player.block = 0;
    world.player.burnDmg = 0;
    world.player.burnTurns = 0;
    world.phase = 'rival';
    world.rival.mana = 10;
    world.rival.hand.push({ uid: 9002, ...CARDS.strike });
    playCard(world, world.rival, 9002);
  }
  return { screen: world.screen === SCREEN_LOSS ? SCREEN_LOSS : world.screen };
}
