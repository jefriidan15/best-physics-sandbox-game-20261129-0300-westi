// render.js — everything Tumbleworks draws, in one place.
// It only uses a small subset of the Canvas 2D API (fillRect, arcs, paths, fillText)
// so the same code draws in the browser and in the headless screenshot renderer.
export const VIEW_W = 1280;
export const VIEW_H = 480;
export const TOOLBAR_H = 56;

export const TOOLS = [
  { id: 'plank', label: 'PLANK', cost: 1, key: '1' },
  { id: 'beam', label: 'BEAM', cost: 2, key: '2' },
  { id: 'ball', label: 'BALL', cost: 1, key: '3' },
  { id: 'wheel', label: 'WHEEL', cost: 2, key: '4' },
  { id: 'rope', label: 'ROPE', cost: 1, key: '5' },
  { id: 'weight', label: 'WEIGHT', cost: 2, key: '6' },
  { id: 'wrecking', label: 'WRECKER', cost: 3, key: '7' },
  { id: 'eraser', label: 'ERASE', cost: 0, key: '8' },
];

const SKY = '#a9d3e8';
const HILL = '#8fb573';
const HILL2 = '#7aa562';
const GROUND_TOP = '#5da24a';
const GROUND = '#7a5230';
const GROUND_DARK = '#5f3d22';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
  ctx.lineTo(x + w, y + h - r);
  ctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawBackground(ctx) {
  ctx.fillStyle = SKY;
  ctx.fillRect(0, TOOLBAR_H, VIEW_W, VIEW_H - TOOLBAR_H);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1120, 120, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(1120, 120, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[220, 110, 1], [640, 92, 0.7], [950, 150, 0.85]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 22 * s, 0, Math.PI * 2);
    ctx.arc(cx + 24 * s, cy + 4 * s, 16 * s, 0, Math.PI * 2);
    ctx.arc(cx - 24 * s, cy + 5 * s, 15 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = HILL2;
  ctx.beginPath();
  ctx.arc(180, 470, 190, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HILL;
  ctx.beginPath();
  ctx.arc(1080, 478, 230, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 452, VIEW_W, VIEW_H - 452);
  ctx.fillStyle = GROUND_TOP;
  ctx.fillRect(0, 452, VIEW_W, 7);
  ctx.fillStyle = GROUND_DARK;
  for (let i = 0; i < 24; i++) {
    const x = ((i * 173) % 1240) + 20;
    const y = 462 + ((i * 37) % 12);
    ctx.fillRect(x, y, 9, 4);
  }
}

function drawSegment(ctx, s) {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(s.x1, s.y1);
  ctx.rotate(ang);
  ctx.fillStyle = '#4c3a26';
  rr(ctx, -2, -s.w / 2 - 2, len + 4, s.w + 4, 4);
  ctx.fill();
  ctx.fillStyle = '#6d543a';
  rr(ctx, 0, -s.w / 2, len, s.w, 3);
  ctx.fill();
  ctx.fillStyle = '#8a6f4d';
  ctx.fillRect(0, -s.w / 2, len, 3);
  ctx.restore();
}

function barBetween(ctx, a, b, w, fill, edge) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(ang);
  ctx.fillStyle = edge;
  rr(ctx, -3, -w / 2 - 2, len + 6, w + 4, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  rr(ctx, 0, -w / 2, len, w, 4);
  ctx.fill();
  ctx.restore();
}

function drawPart(ctx, part) {
  const ps = part.p;
  if (part.kind === 'plank' || part.kind === 'beam') {
    const isBeam = part.kind === 'beam';
    barBetween(ctx, ps[0], ps[1], part.w, isBeam ? '#8b98a8' : '#b07a3f', isBeam ? '#5d6b7c' : '#7d5426');
    const mx = (ps[0].x + ps[1].x) / 2;
    const my = (ps[0].y + ps[1].y) / 2;
    const ang = Math.atan2(ps[1].y - ps[0].y, ps[1].x - ps[0].x);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(ang);
    ctx.fillStyle = isBeam ? '#aeb9c6' : '#c98f4e';
    ctx.fillRect(-part.len / 2 + 8, -2, part.len - 16, 3);
    ctx.fillStyle = isBeam ? '#5d6b7c' : '#7d5426';
    for (const bx of [-part.len / 4, 0, part.len / 4]) {
      ctx.fillRect(bx - 1, -part.w / 2 + 1, 2, part.w - 2);
    }
    ctx.restore();
    for (const p of ps) {
      ctx.fillStyle = isBeam ? '#5d6b7c' : '#6b4423';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (part.kind === 'ball' || part.kind === 'weight' || part.kind === 'target') {
    const p = ps[0];
    const isWeight = part.kind === 'weight';
    const isTarget = part.kind === 'target';
    const col = isWeight ? '#3d4450' : isTarget ? '#ffd23f' : part.color;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r - 1, 0, Math.PI * 2);
    ctx.stroke();
    if (isWeight) {
      ctx.fillStyle = '#20242c';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      text(ctx, '5t', p.x, p.y + 1, 13, '#ffd23f', 'center', 'bold');
    }
    if (isTarget) {
      ctx.fillStyle = '#7a4d00';
      text(ctx, '!', p.x, p.y + 1, 20, '#7a4d00', 'center', 'bold');
    }
  } else if (part.kind === 'wheel') {
    const c = ps[0];
    const r = part.r;
    ctx.fillStyle = '#2e2a26';
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(c.x, c.y, r - 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2e2a26';
    ctx.lineWidth = 3;
    for (let i = 1; i < ps.length; i++) {
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(ps[i].x, ps[i].y);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (part.kind === 'rope') {
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ps[0].x, ps[0].y);
    for (let i = 1; i < ps.length; i++) ctx.lineTo(ps[i].x, ps[i].y);
    ctx.stroke();
    ctx.fillStyle = '#8a6f3d';
    for (const p of ps) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (part.kind === 'wrecking') {
    const pts = ps;
    ctx.strokeStyle = '#8a6f3d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    const b = part.ball;
    ctx.fillStyle = '#23272e';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a505c';
    ctx.beginPath();
    ctx.arc(b.x - 8, b.y - 9, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d6b7c';
    ctx.fillRect(b.x - 14, 66, 28, 6);
  } else if (part.kind === 'crate') {
    ctx.beginPath();
    ctx.moveTo(ps[0].x, ps[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(ps[i].x, ps[i].y);
    ctx.closePath();
    ctx.fillStyle = '#c98f4e';
    ctx.fill();
    ctx.strokeStyle = '#7d5426';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ps[0].x, ps[0].y);
    ctx.lineTo(ps[2].x, ps[2].y);
    ctx.moveTo(ps[1].x, ps[1].y);
    ctx.lineTo(ps[3].x, ps[3].y);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawGhost(ctx, ui) {
  if (!ui.ghost || !ui.mouse) return;
  const { x, y } = ui.mouse;
  ctx.save();
  ctx.globalAlpha = 0.55;
  if (ui.ghost === 'plank' || ui.ghost === 'beam') {
    const len = ui.ghost === 'beam' ? 150 : 96;
    const a = { x: x - len / 2, y };
    const b = { x: x + len / 2, y };
    barBetween(ctx, a, b, ui.ghost === 'beam' ? 13 : 11, '#ffffff', '#888888');
  } else if (ui.ghost === 'ball') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (ui.ghost === 'wheel') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 23, 0, Math.PI * 2);
    ctx.fill();
  } else if (ui.ghost === 'rope') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 75);
    ctx.stroke();
  } else if (ui.ghost === 'weight') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
  } else if (ui.ghost === 'wrecking') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 72);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawToolIcon(ctx, tool, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (tool === 'plank' || tool === 'beam') {
    ctx.fillStyle = tool === 'beam' ? '#8b98a8' : '#b07a3f';
    ctx.fillRect(-22, -5, 44, 10);
    ctx.fillStyle = tool === 'beam' ? '#5d6b7c' : '#7d5426';
    ctx.fillRect(-22, -5, 44, 3);
  } else if (tool === 'ball') {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(-4, -4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'wheel') {
    ctx.fillStyle = '#2e2a26';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'rope') {
    ctx.strokeStyle = '#e8d49a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.lineTo(-6, 0);
    ctx.lineTo(4, -6);
    ctx.lineTo(16, 10);
    ctx.stroke();
  } else if (tool === 'weight') {
    ctx.fillStyle = '#3d4450';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    text(ctx, '5t', 0, 1, 10, '#ffd23f', 'center', 'bold');
  } else if (tool === 'wrecking') {
    ctx.strokeStyle = '#e8d49a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 2);
    ctx.stroke();
    ctx.fillStyle = '#23272e';
    ctx.beginPath();
    ctx.arc(0, 10, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'eraser') {
    ctx.fillStyle = '#e88ca0';
    ctx.save();
    ctx.rotate(-0.5);
    ctx.fillRect(-14, -7, 28, 14);
    ctx.restore();
    ctx.fillStyle = '#7a4d00';
    ctx.fillRect(-14, 5, 28, 3);
  }
  ctx.restore();
}

function drawStar(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function toolButtonRect(i) {
  return { x: 210 + i * 62, y: 6, w: 56, h: 44 };
}

export function drawToolbar(ctx, ui) {
  ctx.fillStyle = '#2b3440';
  ctx.fillRect(0, 0, VIEW_W, TOOLBAR_H);
  ctx.fillStyle = '#1d232c';
  ctx.fillRect(0, TOOLBAR_H - 3, VIEW_W, 3);
  text(ctx, 'TUMBLEWORKS', 14, 17, 13, '#ffd23f', 'left', 'bold');
  text(ctx, 'build · drop · tumble', 14, 38, 10, '#9fb0c3', 'left');
  for (let i = 0; i < TOOLS.length; i++) {
    const t = TOOLS[i];
    const r = toolButtonRect(i);
    const bx = 210 + i * 62;
    const selected = ui.tool === t.id;
    ctx.fillStyle = selected ? '#ffd23f' : '#3a4554';
    rr(ctx, bx, 6, 56, 44, 7);
    ctx.fill();
    drawToolIcon(ctx, t.id, bx + 28, 22);
    text(ctx, t.label, bx + 28, 42, 8, selected ? '#2b3440' : '#dfe7ef', 'center', 'bold');
    if (t.cost > 0) {
      ctx.fillStyle = selected ? '#2b3440' : '#9fb0c3';
      ctx.beginPath();
      ctx.arc(bx + 50, 12, 7, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, String(t.cost), bx + 50, 12, 8, selected ? '#ffd23f' : '#2b3440', 'center', 'bold');
    }
  }
  const rightX = 210 + TOOLS.length * 62 + 14;
  text(ctx, ui.levelName, rightX, 16, 13, '#ffffff', 'left', 'bold');
  text(ctx, `PARTS ${ui.budgetLeft}`, rightX, 38, 11, ui.budgetLeft <= 2 ? '#ff9a7a' : '#9fb0c3', 'left', 'bold');
  const hudX = 1010;
  text(ctx, `SCORE ${ui.score}`, hudX, 16, 12, '#ffffff', 'left', 'bold');
  text(ctx, ui.timeText, hudX, 38, 11, '#9fb0c3', 'left');
  for (let i = 0; i < 3; i++) {
    drawStar(ctx, 1145 + i * 22, 15, 8, i < ui.stars ? '#ffd23f' : '#4a5566');
  }
  text(ctx, ui.paused ? 'PAUSED' : 'PLAYING', 1145, 38, 10, ui.paused ? '#ff9a7a' : '#7fb069', 'left', 'bold');
  const btnX = 1220;
  ctx.fillStyle = '#3a4554';
  rr(ctx, btnX - 8, 8, 52, 20, 5);
  ctx.fill();
  text(ctx, ui.soundOn ? 'SOUND ON' : 'MUTED', btnX + 18, 18, 8, '#dfe7ef', 'center', 'bold');
  ctx.fillStyle = '#3a4554';
  rr(ctx, btnX - 8, 32, 52, 16, 5);
  ctx.fill();
  text(ctx, 'LVL ' + (ui.levelIndex + 1) + '/' + ui.levelCount, btnX + 18, 40, 8, '#dfe7ef', 'center', 'bold');
}

export function drawWorld(ctx, world, ui) {
  drawBackground(ctx);
  for (const s of world.segments) drawSegment(ctx, s);
  for (const part of world.parts) drawPart(ctx, part);
  for (const imp of world.impacts) {
    const a = Math.min(0.5, imp.s / 14);
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(imp.x, imp.y, 4 + imp.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(210,180,120,${(a * 0.7).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(imp.x + 6, imp.y + 3, 3 + imp.s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawGhost(ctx, ui);
  if (ui.dragLine) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ui.dragLine.x1, ui.dragLine.y1);
    ctx.lineTo(ui.dragLine.x2, ui.dragLine.y2);
    ctx.stroke();
  }
  drawToolbar(ctx, ui);
  text(ctx, ui.goalText, 14, TOOLBAR_H + 18, 12, '#24313d', 'left', 'bold');
  if (ui.hint) {
    ctx.fillStyle = 'rgba(43,52,64,0.75)';
    rr(ctx, 10, VIEW_H - 34, 560, 24, 6);
    ctx.fill();
    text(ctx, ui.hint, 20, VIEW_H - 22, 11, '#ffffff', 'left');
  }
  if (ui.won) {
    ctx.fillStyle = 'rgba(20,26,34,0.45)';
    ctx.fillRect(0, TOOLBAR_H, VIEW_W, VIEW_H - TOOLBAR_H);
    ctx.fillStyle = '#ffd23f';
    rr(ctx, 440, 150, 400, 150, 14);
    ctx.fill();
    text(ctx, 'GOAL SMASHED!', 640, 195, 30, '#2b3440', 'center', 'bold');
    text(ctx, ui.winText, 640, 232, 15, '#2b3440', 'center');
    for (let i = 0; i < 3; i++) {
      drawStar(ctx, 580 + i * 60, 268, 20, i < ui.stars ? '#e4572e' : '#ffffff');
    }
    text(ctx, 'press N for the next yard  ·  R to rebuild', 640, 330, 12, '#ffffff', 'center', 'bold');
  } else if (ui.paused) {
    ctx.fillStyle = 'rgba(20,26,34,0.4)';
    ctx.fillRect(0, TOOLBAR_H, VIEW_W, VIEW_H - TOOLBAR_H);
    text(ctx, 'PAUSED — SPACE to resume', 640, 250, 22, '#ffffff', 'center', 'bold');
  }
}
