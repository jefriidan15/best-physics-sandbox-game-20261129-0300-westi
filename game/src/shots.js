// shots.js — the four deterministic screenshot scenes for Tumbleworks.
// Each scene builds a world from a fixed seed with the same parts/levels code the
// browser game uses, steps the physics a fixed number of ticks, and hands the
// finished world to the renderer. No wall-clock, no Math.random: the same seed
// always renders the same pixels.
import { World } from './physics.js';
import { buildLevel } from './levels.js';
import {
  spawnBall, spawnBeam, spawnCrate, spawnPlank, spawnRope, spawnWeight,
  spawnWheel, spawnWreckingBall,
} from './parts.js';
import { makeRng } from './rng.js';

export const SHOT_NAMES = [
  '1-tumbleworks-yard.png',
  '2-wrecking-collapse.png',
  '3-bridge-flight.png',
  '4-goal-smashed.png',
];

function baseUi(overrides) {
  return {
    tool: 'plank',
    mouse: { x: 0, y: 0, down: false },
    ghost: null,
    levelName: 'Free Yard',
    levelIndex: 0,
    levelCount: 4,
    budgetLeft: 12,
    score: 0,
    stars: 0,
    won: false,
    paused: false,
    soundOn: true,
    timeText: '0:42',
    goalText: 'Build anything. No budget, no timer — just tumble.',
    hint: 'Drag planks, balls and wheels into the yard — then drop a weight on them!',
    winText: '',
    dragLine: null,
    ...overrides,
  };
}

function stepWorld(world, ticks) {
  for (let i = 0; i < ticks; i++) world.step();
}

// Shot 1 (cover): the free yard alive — tower, planks, balls and a wheel in motion.
function shotYard() {
  const world = new World(1280, 480);
  buildLevel(world, 'free');
  const rng = makeRng(20261129);
  spawnPlank(world, 520, 300, 0.35);
  spawnPlank(world, 620, 260, -0.3);
  spawnBeam(world, 780, 200, 0.12);
  spawnRope(world, 1000, 120, 6, true);
  spawnBall(world, 180, 120, 16, 4);
  spawnBall(world, 420, 90, 16, 1);
  spawnWeight(world, 860, 110);
  spawnWheel(world, 1080, 380, 23);
  stepWorld(world, 96);
  spawnBall(world, 240 + rng.range(-8, 8), 100, 16, 0);
  stepWorld(world, 24);
  return { world, ui: baseUi({ tool: 'plank', budgetLeft: 9, score: 340, timeText: '0:42' }) };
}

// Shot 2: the wrecking ball mid-swing, smashing the tower — crates flying.
function shotCollapse() {
  const world = new World(1280, 480);
  const level = buildLevel(world, 'tower');
  const wrecker = spawnWreckingBall(world, 420, 130);
  const ball = wrecker.ball;
  ball.x = 340;
  ball.y = 180;
  ball.px = 382;
  ball.py = 202;
  spawnPlank(world, 480, 320, 0.5);
  spawnWeight(world, 900, 120);
  stepWorld(world, 130);
  return {
    world,
    ui: baseUi({
      tool: 'wrecking', levelName: level.name, levelIndex: 1, budgetLeft: 4,
      score: 620, timeText: '1:07',
      goalText: 'Knock every crate off the platform — wrecking ball, weights, anything.',
      hint: 'The tower is coming down — drag the wrecking ball back and let go!',
    }),
  };
}

// Shot 3: the bridge yard — a ball mid-flight over the gap, planks spanning it.
function shotBridge() {
  const world = new World(1280, 480);
  const level = buildLevel(world, 'bridge');
  spawnBeam(world, 645, 390, 0);
  spawnPlank(world, 600, 382, 0.06);
  spawnPlank(world, 690, 382, -0.05);
  const flyer = spawnBall(world, 640, 290, 16, 2);
  const p = flyer.p[0];
  p.px = p.x - 6;
  p.py = p.y + 6;
  spawnBall(world, 200, 200, 16, 0);
  spawnRope(world, 980, 120, 5, true);
  stepWorld(world, 26);
  return {
    world,
    ui: baseUi({
      tool: 'beam', levelName: level.name, levelIndex: 2, budgetLeft: 6,
      score: 480, timeText: '0:58',
      goalText: 'Roll the ball into the green cup. Bridge the gap — planks, beams, ropes.',
      hint: 'The ball is airborne — will the bridge hold?',
    }),
  };
}

// Shot 4: the built result — bridge standing, ball home in the cup, GOAL banner.
function shotGoal() {
  const world = new World(1280, 480);
  const level = buildLevel(world, 'bridge');
  spawnBeam(world, 645, 390, 0);
  spawnPlank(world, 600, 382, 0.06);
  spawnPlank(world, 690, 382, -0.05);
  const home = spawnBall(world, 1140, 420, 16, 3);
  const hp = home.p[0];
  hp.px = hp.x;
  hp.py = hp.y;
  spawnWheel(world, 300, 420, 23);
  spawnCrate(world, 180, 420);
  stepWorld(world, 150);
  return {
    world,
    ui: baseUi({
      tool: 'plank', levelName: level.name, levelIndex: 2, budgetLeft: 8,
      score: 1750, stars: 3, won: true, timeText: '1:12',
      goalText: 'Roll the ball into the green cup. Bridge the gap — planks, beams, ropes.',
      hint: '',
      winText: 'Cleared with 3 parts in 1:12 — 1750 pts',
    }),
  };
}

const BUILDERS = [shotYard, shotCollapse, shotBridge, shotGoal];

export function buildShot(index) {
  return BUILDERS[index]();
}
