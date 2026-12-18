// EMBER COURT — input: mouse clicks on cards and buttons, plus keyboard play.
// The hand is a DOM list, so a click on a card is a play; a click on a card you
// cannot afford shakes it and says why. Keys 1-7 play by hand position.
export function bindInput(world, hooks) {
  const { onPlayCard, onEndTurn, onToggleSound, onOpenHelp, onRestart } = hooks;

  document.getElementById('endturn').addEventListener('click', onEndTurn);
  document.getElementById('btn-sound').addEventListener('click', onToggleSound);
  document.getElementById('btn-help').addEventListener('click', onOpenHelp);
  document.getElementById('btn-restart').addEventListener('click', onRestart);

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'm') { onToggleSound(); return; }
    if (key === ' ' || key === 'enter') {
      // Space / Enter ends the turn while playing; on the title screen it starts.
      if (world.screen === 'play') { event.preventDefault(); onEndTurn(); }
      return;
    }
    const slot = Number.parseInt(key, 10);
    if (slot >= 1 && slot <= 7) {
      const card = world.player.hand[slot - 1];
      if (card) onPlayCard(card, null);
    }
  });

  // The hand is rebuilt by renderAll, so card clicks arrive through this
  // delegation-free callback wired in main.js (see onCard there).
  return {
    /** Called by main.js when a hand card is clicked. */
    cardClicked(card, el) {
      if (world.screen !== 'play' || world.phase !== 'player') return;
      if (world.player.mana < card.cost) {
        if (el) {
          el.animate(
            [{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }],
            { duration: 180 },
          );
        }
        return;
      }
      onPlayCard(card, el);
    },
  };
}
