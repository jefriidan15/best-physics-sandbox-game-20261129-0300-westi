// levels.js — the three challenge yards plus the free yard.
// Each level builds its static scenery (platforms, ramps, goal cups) and its
// starting props, then declares how winning is measured.
import { spawnBall, spawnCrate, spawnPlank, spawnTarget, spawnWheel, partCenter } from './parts.js';

export const LEVELS = [
  {
    id: 'free',
    name: 'Free Yard',
    goal: 'Build anything. No budget, no timer — just tumble.',
    budget: 99,
    build(world) {
      world.addSegment(80, 452, 1200, 452, 10);
      spawnCrate(world, 300, 410);
      spawnCrate(world, 300, 372);
      spawnCrate(world, 340, 410);
      spawnPlank(world, 320, 340, 0.1);
      spawnBall(world, 520, 120, 16, 0);
      spawnWheel(world, 700, 400, 23);
      spawnBall(world, 900, 100, 16, 2);
      spawnBall(world, 980, 100, 16, 1);
    },
    check() {
      return false;
    },
  },
  {
    id: 'tower',
    name: 'Topple the Tower',
    goal: 'Knock every crate off the platform — wrecking ball, weights, anything.',
    budget: 12,
    build(world) {
      world.addSegment(60, 452, 1220, 452, 10);
      world.addSegment(420, 380, 860, 380, 12);
      world.addSegment(420, 380, 420, 452, 10);
      world.addSegment(860, 380, 860, 452, 10);
      spawnCrate(world, 560, 356);
      spawnCrate(world, 640, 356);
      spawnCrate(world, 600, 318);
      spawnCrate(world, 600, 280);
      spawnCrate(world, 720, 356);
      spawnPlank(world, 600, 250, 0);
      spawnTarget(world, 600, 210);
    },
    check(world) {
      const crates = world.parts.filter((p) => p.kind === 'crate');
      if (crates.length === 0) return false;
      return crates.every((c) => {
        const ctr = partCenter(c);
        return ctr.y > 400 || ctr.x < 410 || ctr.x > 870;
      });
    },
  },
  {
    id: 'bridge',
    name: 'Bridge the Gap',
    goal: 'Roll the ball into the green cup. Bridge the gap — planks, beams, ropes.',
    budget: 14,
    build(world) {
      world.addSegment(60, 452, 560, 452, 10);
      world.addSegment(720, 452, 1220, 452, 10);
      world.addSegment(60, 452, 60, 300, 10);
      world.addSegment(60, 300, 220, 300, 10);
      world.addSegment(1220, 452, 1220, 300, 10);
      world.addSegment(1060, 300, 1220, 300, 10);
      world.addSegment(1090, 300, 1090, 452, 8);
      world.addSegment(1190, 300, 1190, 452, 8);
      world.addSegment(600, 452, 600, 396, 8);
      world.addSegment(690, 452, 690, 396, 8);
      spawnBall(world, 140, 260, 16, 2);
      spawnPlank(world, 480, 430, 0.2);
      spawnPlank(world, 800, 430, -0.15);
    },
    check(world) {
      const balls = world.parts.filter((p) => p.kind === 'ball');
      return balls.some((b) => {
        const c = partCenter(b);
        return c.x > 1090 && c.x < 1190 && c.y > 300 && c.y < 445;
      });
    },
  },
  {
    id: 'rollhome',
    name: 'Roll Home',
    goal: 'Get a ball to the flag on the far roof. Build ramps, swing ropes, launch it.',
    budget: 16,
    build(world) {
      world.addSegment(60, 452, 1220, 452, 10);
      world.addSegment(60, 452, 60, 340, 10);
      world.addSegment(60, 340, 260, 340, 10);
      world.addSegment(940, 452, 940, 250, 10);
      world.addSegment(940, 250, 1220, 250, 10);
      world.addSegment(1000, 250, 1000, 452, 8);
      spawnBall(world, 150, 300, 16, 3);
      spawnCrate(world, 420, 420);
      spawnCrate(world, 460, 420);
      spawnCrate(world, 440, 382);
      spawnWheel(world, 820, 420, 23);
    },
    check(world) {
      const balls = world.parts.filter((p) => p.kind === 'ball');
      return balls.some((b) => {
        const c = partCenter(b);
        return c.x > 960 && c.y < 250;
      });
    },
  },
];

export function buildLevel(world, levelId) {
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
  world.particles = [];
  world.constraints = [];
  world.segments = [];
  world.parts = [];
  world.broken = [];
  world.impacts = [];
  world.tick = 0;
  level.build(world);
  return level;
}
