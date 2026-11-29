// main.js — Tumbleworks browser entry point.
// Fixed-timestep loop, level flow, budget, scoring and the bridge between the
// canvas, the input handlers and the sound effects.
import { World, STEP } from './physics.js';
import { LEVELS, buildLevel } from './levels.js';
import { drawWorld, VIEW_W, VIEW_H } from './render.js';
import { attachInput } from './input.js';
import { Sfx } from './audio.js';
import {
  spawnPlank, spawnBeam, spawnBall, spawnWheel, spawnRope, spawnWeight,
  spawnWreckingBall, TOOL_COST,
} from './parts.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const sfx = new Sfx();

const game = {
  world: new World(VIEW_W, VIEW_H),
  levelIndex: 0,
  level: null,
  tool: 'plank',
  budgetLeft: 0,
  score: 0,
  stars: 0,
  won: false,
  paused: false,
  soundOn: true,
  timeSec: 0,
  hint: '',
  hintUntil: 0,
  builtParts: [],
  input: null,

  selectTool(id) {
    this.tool = id;
    sfx.ensure();
    sfx.pop();
  },

  togglePause() {
    this.paused = !this.paused;
  },

  toggleSound() {
    this.soundOn = sfx.toggle();
  },

  flash(msg) {
    this.hint = msg;
    this.hintUntil = this.timeSec + 3;
  },

  placePart(tool, x, y, angle = 0) {
    const w = this.world;
    let part = null;
    if (tool === 'plank') part = spawnPlank(w, x, y, angle);
    else if (tool === 'beam') part = spawnBeam(w, x, y, angle);
    else if (tool === 'ball') part = spawnBall(w, x, y, 16, this.builtParts.length % 5);
    else if (tool === 'wheel') part = spawnWheel(w, x, y, 23);
    else if (tool === 'rope') part = spawnRope(w, x, y, 6, false);
    else if (tool === 'weight') part = spawnWeight(w, x, y);
    else if (tool === 'wrecking') part = spawnWreckingBall(w, x, y);
    if (!part) return;
    this.budgetLeft -= TOOL_COST[tool] ?? 0;
    this.builtParts.push(part);
    sfx.ensure();
    sfx.pop();
  },

  eraseAt(x, y) {
    const part = this.partAt(x, y);
    if (!part) return;
    if (this.builtParts.includes(part)) {
      this.budgetLeft += TOOL_COST[part.kind] ?? 0;
      this.builtParts = this.builtParts.filter((p) => p !== part);
    }
    this.world.removePart(part);
    sfx.ensure();
    sfx.crack();
  },

  partAt(x, y) {
    let best = null;
    let bestD = 30;
    for (const part of this.world.parts) {
      for (const p of part.p) {
        const d = Math.hypot(p.x - x, p.y - y) + (part.kind === 'plank' || part.kind === 'beam' ? 0 : 6);
        if (d < bestD) {
          bestD = d;
          best = part;
        }
      }
    }
    return best;
  },

  resetLevel() {
    this.loadLevel(this.levelIndex);
  },

  clearBuilt() {
    for (const part of [...this.builtParts]) this.world.removePart(part);
    this.builtParts = [];
    this.budgetLeft = this.level.budget;
    this.score = 0;
    this.stars = 0;
    this.won = false;
  },

  nextLevel() {
    this.loadLevel((this.levelIndex + 1) % LEVELS.length);
  },

  loadLevel(i) {
    this.levelIndex = i;
    this.level = buildLevel(this.world, LEVELS[i].id);
    this.budgetLeft = this.level.budget;
    this.score = 0;
    this.stars = 0;
    this.won = false;
    this.paused = false;
    this.timeSec = 0;
    this.builtParts = [];
    this.hint = LEVELS[i].id === 'free'
      ? 'Drag planks, balls and wheels into the yard — then drop a weight on them!'
      : 'Build with the toolbar, then watch physics do the rest.';
    this.hintUntil = 999;
  },

  ui() {
    const mins = Math.floor(this.timeSec / 60);
    const secs = Math.floor(this.timeSec % 60);
    return {
      tool: this.tool,
      mouse: this.input ? this.input.mouse : { x: 0, y: 0, down: false },
      ghost: this.input && this.input.mouse.y > 56 ? this.tool : null,
      levelName: this.level.name,
      levelIndex: this.levelIndex,
      levelCount: LEVELS.length,
      budgetLeft: this.budgetLeft,
      score: this.score,
      stars: this.stars,
      won: this.won,
      paused: this.paused,
      soundOn: this.soundOn,
      timeText: `${mins}:${String(secs).padStart(2, '0')}`,
      goalText: this.level.goal,
      hint: this.timeSec < this.hintUntil ? this.hint : '',
      winText: `Cleared with ${this.builtParts.length} parts in ${this.timeText} — ${this.score} pts`,
      dragLine: null,
    };
  },
};

game.input = attachInput(canvas, game);
game.loadLevel(0);

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!game.paused) {
    acc += dt;
    while (acc >= STEP) {
      game.world.step();
      game.timeSec += STEP;
      acc -= STEP;
      if (game.world.impacts.length > 0) {
        const big = game.world.impacts.reduce((m, i) => Math.max(m, i.s), 0);
        if (big > 3) sfx.thunk(big);
      }
      if (game.world.broken.length > 0) sfx.crack();
      if (!game.won && game.level.check(game.world)) {
        game.won = true;
        const used = game.builtParts.length;
        const budget = game.level.budget;
        game.stars = used <= Math.ceil(budget * 0.4) ? 3 : used <= Math.ceil(budget * 0.7) ? 2 : 1;
        game.score = 1000 - used * 40 - Math.floor(game.timeSec) * 2;
        if (game.score < 100) game.score = 100;
        game.score += game.stars * 250;
        sfx.win();
      }
    }
  }
  drawWorld(ctx, game.world, game.ui());
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', () => sfx.ensure(), { once: true });
requestAnimationFrame(frame);
