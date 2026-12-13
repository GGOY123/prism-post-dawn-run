// Mouse + keyboard input. Clicks resolve against regions the HUD registered
// during the last draw; hover tracks cards for the lift effect.
import { STAGE_W, STAGE_H } from './config.js';

export function attachInput(canvas, G, dispatch) {
  function toStage(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (STAGE_W / rect.width),
      y: (event.clientY - rect.top) * (STAGE_H / rect.height),
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toStage(event);
    G.mouse = { x, y };
    G.hoverUid = null;
    for (const r of G.handRects || []) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) G.hoverUid = r.inst.uid;
    }
    if (G.screen === 'reward' && G.reward) {
      for (const b of G.buttons) {
        if (b.action === 'reward-card' && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          G.hoverUid = b.data.uid;
        }
      }
    }
    canvas.style.cursor = G.buttons.some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
      ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', () => dispatch('pointer'));
  canvas.addEventListener('click', (event) => {
    const { x, y } = toStage(event);
    // Last registered region wins (overlays register after the screen).
    for (let i = G.buttons.length - 1; i >= 0; i--) {
      const b = G.buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        dispatch(b.action, b.data);
        return;
      }
    }
    dispatch('background', { x, y });
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '9') dispatch('key-card', Number(key) - 1);
    else if (key === 'enter' || key === ' ') { event.preventDefault(); dispatch('key-confirm'); }
    else if (key === 'escape') dispatch('key-cancel');
    else if (key === 'h') dispatch('help');
    else if (key === 'm') dispatch('mute');
    else if (key === 'tab') { event.preventDefault(); dispatch('key-target'); }
  });
}
