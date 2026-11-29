// physics.js — Tumbleworks' own tiny verlet physics engine.
// Particles with previous positions, distance constraints, circle collisions and
// static segments. Fixed timestep, seeded, no external library.
export const STEP = 1 / 60;
export const GRAVITY = 1500;

export class World {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.groundY = 452;
    this.ceilingY = 64;
    this.particles = [];
    this.constraints = [];
    this.segments = [];
    this.parts = [];
    this.nextPartId = 1;
    this.broken = [];
    this.impacts = [];
    this.gravityScale = 1;
    this.tick = 0;
  }

  addParticle(x, y, opts = {}) {
    const p = {
      x, y, px: x, py: y,
      r: opts.r ?? 4,
      invM: opts.fixed ? 0 : 1 / (opts.mass ?? 1),
      fixed: !!opts.fixed,
      rest: opts.rest ?? 0.55,
      friction: opts.friction ?? 0.12,
      mat: opts.mat ?? 'wood',
      id: this.particles.length,
    };
    this.particles.push(p);
    return p;
  }

  addConstraint(a, b, opts = {}) {
    const c = {
      a, b,
      rest: opts.rest ?? Math.hypot(a.x - b.x, a.y - b.y),
      stiff: opts.stiff ?? 1,
      breakAt: opts.breakAt ?? 0,
      kind: opts.kind ?? 'bar',
      broken: false,
    };
    this.constraints.push(c);
    return c;
  }

  addSegment(x1, y1, x2, y2, w = 6) {
    const s = { x1, y1, x2, y2, w };
    this.segments.push(s);
    return s;
  }

  registerPart(kind, particles, data = {}) {
    const part = { id: this.nextPartId++, kind, p: particles, ...data };
    this.parts.push(part);
    return part;
  }

  removePart(part) {
    const dead = new Set(part.p.map((p) => p.id));
    this.constraints = this.constraints.filter(
      (c) => !dead.has(c.a.id) && !dead.has(c.b.id),
    );
    this.particles = this.particles.filter((p) => !dead.has(p.id));
    this.parts = this.parts.filter((q) => q.id !== part.id);
  }

  nearestParticle(x, y, maxDist, excludePart = null) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.particles) {
      if (excludePart && excludePart.p.includes(p)) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  weld(particle, maxDist = 18) {
    let best = null;
    let bestD = maxDist;
    for (const q of this.particles) {
      if (q === particle || q.fixed) continue;
      const d = Math.hypot(q.x - particle.x, q.y - particle.y);
      if (d < bestD) {
        bestD = d;
        best = q;
      }
    }
    if (best) {
      this.addConstraint(particle, best, { rest: 0, stiff: 1, kind: 'weld', breakAt: 0 });
      return best;
    }
    return null;
  }

  step() {
    this.tick++;
    this.impacts = [];
    this.broken = [];
    const dt2 = STEP * STEP;
    const g = GRAVITY * this.gravityScale * dt2;
    for (const p of this.particles) {
      if (p.fixed) continue;
      const vx = (p.x - p.px) * 0.999;
      const vy = (p.y - p.py) * 0.999;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + g;
    }
    if (this.drag) this.applyDrag();
    for (let i = 0; i < 3; i++) this.solveConstraints();
    this.collide();
    this.bounds();
  }

  applyDrag() {
    const d = this.drag;
    if (!d.p) return;
    const p = d.p;
    p.x += (d.x - p.x) * 0.55;
    p.y += (d.y - p.y) * 0.55;
    p.px = p.x;
    p.py = p.y;
  }

  solveConstraints() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      if (c.breakAt > 0 && Math.abs(dist - c.rest) > c.breakAt) {
        c.broken = true;
        this.broken.push(c);
        continue;
      }
      const diff = ((dist - c.rest) / dist) * c.stiff;
      const w = c.a.invM + c.b.invM;
      if (w === 0) continue;
      const fa = c.a.invM / w;
      const fb = c.b.invM / w;
      c.a.x += dx * diff * fa;
      c.a.y += dy * diff * fa;
      c.b.x -= dx * diff * fb;
      c.b.y -= dy * diff * fb;
    }
  }

  collide() {
    const ps = this.particles;
    const n = ps.length;
    for (let i = 0; i < n; i++) {
      const a = ps[i];
      for (let j = i + 1; j < n; j++) {
        const b = ps[j];
        const minD = a.r + b.r;
        if (minD <= 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= minD * minD || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const overlap = (minD - d) / d;
        const w = a.invM + b.invM;
        if (w === 0) continue;
        const fa = a.invM / w;
        const fb = b.invM / w;
        a.x -= dx * overlap * fa;
        a.y -= dy * overlap * fa;
        b.x += dx * overlap * fb;
        b.y += dy * overlap * fb;
        const impact = Math.abs((a.x - a.px) - (b.x - b.px)) + Math.abs((a.y - a.py) - (b.y - b.py));
        if (impact > 2.2 && this.impacts.length < 24) {
          this.impacts.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, s: impact });
        }
      }
    }
    for (const p of ps) {
      if (p.fixed) continue;
      for (const s of this.segments) this.collideSegment(p, s);
    }
  }

  collideSegment(p, s) {
    const dx = s.x2 - s.x1;
    const dy = s.y2 - s.y1;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = s.x1 + dx * t;
    const cy = s.y1 + dy * t;
    const ox = p.x - cx;
    const oy = p.y - cy;
    const d = Math.hypot(ox, oy) || 0.0001;
    const minD = p.r + s.w / 2;
    if (d >= minD) return;
    const push = (minD - d) / d;
    p.x += ox * push;
    p.y += oy * push;
    const nx = ox / d;
    const ny = oy / d;
    const vx = p.x - p.px;
    const vy = p.y - p.py;
    const vn = vx * nx + vy * ny;
    if (vn < 0) {
      const bounce = -vn * p.rest;
      p.px = p.x - (vx - nx * vn + nx * bounce) * (1 - p.friction * 0.4);
      p.py = p.y - (vy - ny * vn + ny * bounce);
      if (-vn > 3 && this.impacts.length < 24) {
        this.impacts.push({ x: p.x, y: p.y, s: -vn });
      }
    }
  }

  bounds() {
    for (const p of this.particles) {
      if (p.fixed) continue;
      if (p.y + p.r > this.groundY) {
        p.y = this.groundY - p.r;
        const vy = p.y - p.py;
        if (vy > 0) {
          p.py = p.y + vy * p.rest;
          const vx = p.x - p.px;
          p.px = p.x - vx * (1 - p.friction);
        }
        if (vy > 4 && this.impacts.length < 24) {
          this.impacts.push({ x: p.x, y: this.groundY, s: vy });
        }
      }
      if (p.y - p.r < this.ceilingY) {
        p.y = this.ceilingY + p.r;
        p.py = p.y;
      }
      if (p.x - p.r < 6) {
        p.x = 6 + p.r;
        p.px = p.x;
      }
      if (p.x + p.r > this.width - 6) {
        p.x = this.width - 6 - p.r;
        p.px = p.x;
      }
    }
  }
}
