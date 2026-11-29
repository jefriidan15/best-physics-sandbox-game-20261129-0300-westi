// parts.js — the buildable pieces of Tumbleworks.
// Every part is a small cluster of verlet particles plus constraints, so planks bend
// a little, ropes swing, wheels roll and crates tumble instead of sliding as boxes.
export const TOOL_COST = {
  plank: 1, beam: 2, ball: 1, wheel: 2, rope: 1, weight: 2, wrecking: 3,
};

function bar(world, x, y, angle, len, opts) {
  const dx = Math.cos(angle) * len / 2;
  const dy = Math.sin(angle) * len / 2;
  const a = world.addParticle(x - dx, y - dy, { r: 5, mass: opts.mass ?? 1, mat: opts.mat });
  const b = world.addParticle(x + dx, y + dy, { r: 5, mass: opts.mass ?? 1, mat: opts.mat });
  world.addConstraint(a, b, { stiff: 1, breakAt: opts.breakAt ?? 0, kind: 'bar' });
  return { a, b };
}

export function spawnPlank(world, x, y, angle = 0) {
  const { a, b } = bar(world, x, y, angle, 96, { mass: 1, mat: 'wood', breakAt: 9 });
  const part = world.registerPart('plank', [a, b], { len: 96, w: 11 });
  world.weld(a);
  world.weld(b);
  return part;
}

export function spawnBeam(world, x, y, angle = 0) {
  const { a, b } = bar(world, x, y, angle, 150, { mass: 2.4, mat: 'steel', breakAt: 16 });
  const part = world.registerPart('beam', [a, b], { len: 150, w: 13 });
  world.weld(a);
  world.weld(b);
  return part;
}

export function spawnBall(world, x, y, r = 16, color = 0) {
  const colors = ['#e4572e', '#f3a712', '#2e86ab', '#7fb069', '#a06cd5'];
  const p = world.addParticle(x, y, { r, mass: 1, mat: 'rubber', rest: 0.62 });
  return world.registerPart('ball', [p], { color: colors[color % colors.length] });
}

export function spawnWeight(world, x, y) {
  const p = world.addParticle(x, y, { r: 20, mass: 6, mat: 'iron', rest: 0.08, friction: 0.25 });
  return world.registerPart('weight', [p], {});
}

export function spawnWheel(world, x, y, r = 23) {
  const center = world.addParticle(x, y, { r: 6, mass: 1.4, mat: 'rubber', rest: 0.3 });
  const rim = [];
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const p = world.addParticle(x + Math.cos(a) * r, y + Math.sin(a) * r, {
      r: 6, mass: 0.7, mat: 'rubber', rest: 0.3,
    });
    rim.push(p);
    world.addConstraint(center, p, { stiff: 1, kind: 'spoke' });
  }
  for (let i = 0; i < n; i++) {
    world.addConstraint(rim[i], rim[(i + 1) % n], { stiff: 0.9, kind: 'rim' });
  }
  return world.registerPart('wheel', [center, ...rim], { r });
}

export function spawnRope(world, x, y, segments = 6, anchored = false) {
  const pts = [];
  let prev = null;
  for (let i = 0; i < segments; i++) {
    const p = world.addParticle(x, y + i * 15, {
      r: 3, mass: 0.35, mat: 'rope', fixed: anchored && i === 0,
    });
    pts.push(p);
    if (prev) world.addConstraint(prev, p, { stiff: 1, kind: 'rope' });
    prev = p;
  }
  return world.registerPart('rope', pts, { anchored });
}

export function spawnWreckingBall(world, x, y = 120) {
  const anchor = world.addParticle(x, 72, { r: 4, fixed: true, mat: 'steel' });
  const pts = [anchor];
  let prev = anchor;
  const n = 7;
  for (let i = 1; i <= n; i++) {
    const p = world.addParticle(x, 72 + i * 16, { r: 3, mass: 0.4, mat: 'rope' });
    pts.push(p);
    world.addConstraint(prev, p, { stiff: 1, kind: 'rope' });
    prev = p;
  }
  const ball = world.addParticle(x, 72 + n * 16 + 22, { r: 26, mass: 9, mat: 'iron', rest: 0.15 });
  pts.push(ball);
  world.addConstraint(prev, ball, { stiff: 1, kind: 'rope' });
  return world.registerPart('wrecking', pts, { ball, anchor });
}

export function spawnCrate(world, x, y, size = 36) {
  const h = size / 2;
  const tl = world.addParticle(x - h, y - h, { r: 4, mass: 1, mat: 'crate' });
  const tr = world.addParticle(x + h, y - h, { r: 4, mass: 1, mat: 'crate' });
  const br = world.addParticle(x + h, y + h, { r: 4, mass: 1, mat: 'crate' });
  const bl = world.addParticle(x - h, y + h, { r: 4, mass: 1, mat: 'crate' });
  const corners = [tl, tr, br, bl];
  for (let i = 0; i < 4; i++) {
    world.addConstraint(corners[i], corners[(i + 1) % 4], { stiff: 1, kind: 'bar' });
  }
  world.addConstraint(tl, br, { stiff: 1, kind: 'bar' });
  world.addConstraint(tr, bl, { stiff: 1, kind: 'bar' });
  return world.registerPart('crate', corners, { size });
}

export function spawnTarget(world, x, y) {
  const p = world.addParticle(x, y, { r: 14, mass: 1, mat: 'target', rest: 0.4 });
  return world.registerPart('target', [p], {});
}

export function partCenter(part) {
  let x = 0;
  let y = 0;
  for (const p of part.p) {
    x += p.x;
    y += p.y;
  }
  return { x: x / part.p.length, y: y / part.p.length };
}
