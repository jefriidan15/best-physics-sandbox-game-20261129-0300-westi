// input.js — mouse and keyboard for Tumbleworks.
// Click a toolbar tool, then click in the yard to place it (drag to aim a plank or
// beam). Click-drag any existing part to move it. Right-click (or the eraser)
// removes a part. Keys 1-8 pick tools, Space pauses, R rebuilds, N next yard.
import { TOOLS, toolButtonRect } from './render.js';
import { TOOL_COST } from './parts.js';

export function attachInput(canvas, game) {
  const state = {
    mouse: { x: 0, y: 0, down: false },
    downAt: null,
    dragParticle: null,
    placing: false,
  };

  function toLocal(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function toolbarHit(x, y) {
    if (y < 6 || y > 50) return -1;
    for (let i = 0; i < TOOLS.length; i++) {
      const r = toolButtonRect(i);
      if (x >= r.x && x <= r.x + r.w) return i;
    }
    return -1;
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = toLocal(e);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.down = true;
    state.downAt = { x: p.x, y: p.y };
    if (p.y < 56) {
      const i = toolbarHit(p.x, p.y);
      if (i >= 0) {
        game.selectTool(TOOLS[i].id);
        return;
      }
      if (p.x > 1212 && p.y < 28) {
        game.toggleSound();
        return;
      }
      if (p.x > 1212 && p.y >= 28) {
        game.nextLevel();
        return;
      }
      return;
    }
    if (e.button === 2 || game.tool === 'eraser') {
      game.eraseAt(p.x, p.y);
      state.downAt = null;
      return;
    }
    const near = game.world.nearestParticle(p.x, p.y, 18);
    if (near) {
      state.dragParticle = near;
      game.world.drag = { p: near, x: p.x, y: p.y };
    } else if (game.tool) {
      state.placing = true;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = toLocal(e);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    if (state.dragParticle && game.world.drag) {
      game.world.drag.x = p.x;
      game.world.drag.y = p.y;
    }
    if (state.downAt && state.dragParticle) {
      const moved = Math.hypot(p.x - state.downAt.x, p.y - state.downAt.y);
      if (moved > 10) state.placing = false;
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    const p = toLocal(e);
    state.mouse.down = false;
    if (state.dragParticle) {
      state.dragParticle = null;
      game.world.drag = null;
      state.placing = false;
      state.downAt = null;
      return;
    }
    if (state.placing && game.tool) {
      const cost = TOOL_COST[game.tool] ?? 0;
      if (game.budgetLeft >= cost) {
        let angle = 0;
        if ((game.tool === 'plank' || game.tool === 'beam') && state.downAt) {
          angle = Math.atan2(p.y - state.downAt.y, p.x - state.downAt.x);
          if (Math.hypot(p.x - state.downAt.x, p.y - state.downAt.y) < 10) angle = 0;
        }
        const px = state.downAt ? (p.x + state.downAt.x) / 2 : p.x;
        const py = state.downAt ? (p.y + state.downAt.y) / 2 : p.y;
        game.placePart(game.tool, px, py, angle);
      } else {
        game.flash('Not enough parts left — press R to rebuild!');
      }
    }
    state.placing = false;
    state.downAt = null;
  });

  canvas.addEventListener('pointerleave', () => {
    state.mouse.down = false;
    if (state.dragParticle) {
      state.dragParticle = null;
      game.world.drag = null;
    }
    state.placing = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    const tool = TOOLS.find((t) => t.key === k);
    if (tool) {
      game.selectTool(tool.id);
      return;
    }
    if (k === ' ') {
      e.preventDefault();
      game.togglePause();
    } else if (k === 'r') {
      game.resetLevel();
    } else if (k === 'n') {
      game.nextLevel();
    } else if (k === 'c') {
      game.clearBuilt();
    } else if (k === 'm') {
      game.toggleSound();
    }
  });

  return state;
}
