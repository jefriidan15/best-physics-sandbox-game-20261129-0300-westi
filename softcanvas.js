// softcanvas.js — a tiny software Canvas 2D subset plus a PNG encoder, Node stdlib only.
// It implements exactly the Canvas calls render.js uses, so main.ts can render the
// game's own screenshots headlessly and deterministically (no browser, no network).
import { deflateSync } from 'node:zlib';

// ---- 5x7 bitmap font (rows are 5 bits, top to bottom) ----
const GLYPHS = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  '-': [0, 0, 0, 0x0e, 0, 0, 0],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '*': [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
  _: [0, 0, 0, 0, 0, 0, 0x1f],
  '·': [0, 0, 0x04, 0x04, 0, 0, 0],
  '—': [0, 0, 0, 0x1f, 0, 0, 0],
};

function parseColor(str) {
  if (typeof str !== 'string') return [0, 0, 0, 255];
  const s = str.trim();
  const rgba = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/);
  if (rgba) {
    return [
      Number(rgba[1]), Number(rgba[2]), Number(rgba[3]),
      Math.round((rgba[4] === undefined ? 1 : Number(rgba[4])) * 255),
    ];
  }
  const hex = s.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hex) {
    const h = hex[1];
    if (h.length === 3) {
      return [
        parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16), 255,
      ];
    }
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 255];
  }
  return [0, 0, 0, 255];
}

function identity() {
  return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
}

function multiply(m1, m2) {
  return {
    a: m1.a * m2.a + m1.c * m2.b,
    b: m1.b * m2.a + m1.d * m2.b,
    c: m1.a * m2.c + m1.c * m2.d,
    d: m1.b * m2.c + m1.d * m2.d,
    e: m1.a * m2.e + m1.c * m2.f + m1.e,
    f: m1.b * m2.e + m1.d * m2.f + m1.f,
  };
}

export class SoftCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.buf = new Uint8Array(width * height * 4);
    this.fillStyle = '#000000';
    this.strokeStyle = '#000000';
    this.lineWidth = 1;
    this.globalAlpha = 1;
    this.font = '10px sans-serif';
    this.textAlign = 'left';
    this.textBaseline = 'alphabetic';
    this._m = identity();
    this._stack = [];
    this._path = [];
  }

  save() {
    this._stack.push({
      m: { ...this._m }, fillStyle: this.fillStyle, strokeStyle: this.strokeStyle,
      lineWidth: this.lineWidth, globalAlpha: this.globalAlpha, font: this.font,
      textAlign: this.textAlign, textBaseline: this.textBaseline,
    });
  }

  restore() {
    const s = this._stack.pop();
    if (!s) return;
    this._m = s.m;
    this.fillStyle = s.fillStyle;
    this.strokeStyle = s.strokeStyle;
    this.lineWidth = s.lineWidth;
    this.globalAlpha = s.globalAlpha;
    this.font = s.font;
    this.textAlign = s.textAlign;
    this.textBaseline = s.textBaseline;
  }

  translate(x, y) {
    this._m = multiply(this._m, { a: 1, b: 0, c: 0, d: 1, e: x, f: y });
  }

  rotate(a) {
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    this._m = multiply(this._m, { a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 });
  }

  scale(x, y) {
    this._m = multiply(this._m, { a: x, b: 0, c: 0, d: y, e: 0, f: 0 });
  }

  _t(x, y) {
    const m = this._m;
    return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
  }

  _scaleFactor() {
    const m = this._m;
    return (Math.hypot(m.a, m.b) + Math.hypot(m.c, m.d)) / 2 || 1;
  }

  beginPath() {
    this._path = [];
  }

  moveTo(x, y) {
    this._path.push({ op: 'm', p: this._t(x, y) });
  }

  lineTo(x, y) {
    this._path.push({ op: 'l', p: this._t(x, y) });
  }

  closePath() {
    this._path.push({ op: 'z' });
  }

  arc(x, y, r, start, end, anticlockwise = false) {
    const steps = Math.max(8, Math.min(96, Math.ceil(Math.abs(end - start) * r / 4)));
    const dir = anticlockwise ? -1 : 1;
    const total = (end - start) * dir;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const a = start + dir * (total * i) / steps;
      pts.push(this._t(x + Math.cos(a) * r, y + Math.sin(a) * r));
    }
    if (this._path.length === 0 || this._path[this._path.length - 1].op === 'z') {
      this._path.push({ op: 'm', p: pts[0] });
    } else {
      this._path.push({ op: 'l', p: pts[0] });
    }
    for (let i = 1; i < pts.length; i++) this._path.push({ op: 'l', p: pts[i] });
  }

  rect(x, y, w, h) {
    const p1 = this._t(x, y);
    const p2 = this._t(x + w, y);
    const p3 = this._t(x + w, y + h);
    const p4 = this._t(x, y + h);
    this._path.push({ op: 'm', p: p1 }, { op: 'l', p: p2 }, { op: 'l', p: p3 }, { op: 'l', p: p4 }, { op: 'z' });
  }

  _blend(ix, r, g, b, a) {
    if (a <= 0) return;
    const o = ix * 4;
    const srcA = a / 255;
    const dstA = this.buf[o + 3] / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;
    this.buf[o] = Math.round((r * srcA + this.buf[o] * dstA * (1 - srcA)) / outA);
    this.buf[o + 1] = Math.round((g * srcA + this.buf[o + 1] * dstA * (1 - srcA)) / outA);
    this.buf[o + 2] = Math.round((b * srcA + this.buf[o + 2] * dstA * (1 - srcA)) / outA);
    this.buf[o + 3] = Math.round(outA * 255);
  }

  _fillPixel(x, y, color) {
    const ix = Math.floor(y);
    const jx = Math.floor(x);
    if (jx < 0 || jx >= this.width || ix < 0 || ix >= this.height) return;
    this._blend(ix * this.width + jx, color[0], color[1], color[2], color[3]);
  }

  _fillSpan(y, x0, x1, color) {
    const iy = Math.floor(y);
    if (iy < 0 || iy >= this.height) return;
    let xa = Math.max(0, Math.ceil(x0));
    let xb = Math.min(this.width - 1, Math.floor(x1));
    for (let x = xa; x <= xb; x++) {
      this._blend(iy * this.width + x, color[0], color[1], color[2], color[3]);
    }
  }

  _subpaths() {
    const subs = [];
    let cur = [];
    for (const cmd of this._path) {
      if (cmd.op === 'm') {
        if (cur.length > 0) subs.push(cur);
        cur = [cmd.p];
      } else if (cmd.op === 'l') {
        cur.push(cmd.p);
      } else if (cmd.op === 'z') {
        if (cur.length > 0) {
          cur.push(cur[0]);
          subs.push(cur);
          cur = [];
        }
      }
    }
    if (cur.length > 0) subs.push(cur);
    return subs;
  }

  _fillPoly(points, color) {
    if (points.length < 3) return;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of points) {
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
    const y0 = Math.max(0, Math.floor(minY));
    const y1 = Math.min(this.height - 1, Math.ceil(maxY));
    for (let y = y0; y <= y1; y++) {
      const yc = y + 0.5;
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        if (a[1] === b[1]) continue;
        const lo = Math.min(a[1], b[1]);
        const hi = Math.max(a[1], b[1]);
        if (yc < lo || yc >= hi) continue;
        const t = (yc - a[1]) / (b[1] - a[1]);
        const x = a[0] + t * (b[0] - a[0]);
        const winding = a[1] < b[1] ? 1 : -1;
        xs.push([x, winding]);
      }
      xs.sort((p, q) => p[0] - q[0]);
      let w = 0;
      for (let i = 0; i < xs.length - 1; i++) {
        w += xs[i][1];
        if (w !== 0) this._fillSpan(y, xs[i][0], xs[i + 1][0], color);
      }
    }
  }

  fill() {
    const [r, g, b, a] = parseColor(this.fillStyle);
    const alpha = Math.round(a * this.globalAlpha);
    const color = [r, g, b, alpha];
    for (const sub of this._subpaths()) {
      if (sub.length < 3) continue;
      this._fillPoly(sub, color);
    }
  }

  _strokeSegment(x1, y1, x2, y2, w, color) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.001) {
      this._fillCircle(x1, y1, w / 2, color);
      return;
    }
    const nx = -dy / len;
    const ny = dx / len;
    const hw = w / 2;
    this._fillPoly(
      [
        [x1 + nx * hw, y1 + ny * hw],
        [x2 + nx * hw, y2 + ny * hw],
        [x2 - nx * hw, y2 - ny * hw],
        [x1 - nx * hw, y1 - ny * hw],
      ],
      color,
    );
    this._fillCircle(x1, y1, hw, color);
    this._fillCircle(x2, y2, hw, color);
  }

  _fillCircle(cx, cy, r, color) {
    if (r <= 0) return;
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - cy;
      const half = Math.sqrt(Math.max(0, r * r - dy * dy));
      this._fillSpan(y, cx - half, cx + half, color);
    }
  }

  stroke() {
    const [r, g, b, a] = parseColor(this.strokeStyle);
    const alpha = Math.round(a * this.globalAlpha);
    const color = [r, g, b, alpha];
    const w = Math.max(0.5, this.lineWidth * this._scaleFactor());
    for (const sub of this._subpaths()) {
      for (let i = 0; i < sub.length - 1; i++) {
        this._strokeSegment(sub[i][0], sub[i][1], sub[i + 1][0], sub[i + 1][1], w, color);
      }
    }
  }

  fillRect(x, y, w, h) {
    const p1 = this._t(x, y);
    const p2 = this._t(x + w, y);
    const p3 = this._t(x + w, y + h);
    const p4 = this._t(x, y + h);
    const [r, g, b, a] = parseColor(this.fillStyle);
    const alpha = Math.round(a * this.globalAlpha);
    this._fillPoly([p1, p2, p3, p4], [r, g, b, alpha]);
  }

  strokeRect(x, y, w, h) {
    this.beginPath();
    this.rect(x, y, w, h);
    this.stroke();
  }

  clearRect(x, y, w, h) {
    const x0 = Math.max(0, Math.floor(x));
    const x1 = Math.min(this.width, Math.ceil(x + w));
    const y0 = Math.max(0, Math.floor(y));
    const y1 = Math.min(this.height, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) {
        const o = (yy * this.width + xx) * 4;
        this.buf[o] = 0;
        this.buf[o + 1] = 0;
        this.buf[o + 2] = 0;
        this.buf[o + 3] = 0;
      }
    }
  }

  fillText(str, x, y) {
    const m = /(\d+(?:\.\d+)?)px/.exec(this.font || '');
    const size = m ? Number(m[1]) : 10;
    const scale = size / 7;
    const text = String(str).toUpperCase();
    let totalW = 0;
    for (const ch of text) totalW += (GLYPHS[ch] ? 6 : 6) * scale;
    totalW -= scale;
    const [tx, ty] = this._t(x, y);
    let ox = tx;
    if (this.textAlign === 'center') ox = tx - totalW / 2;
    else if (this.textAlign === 'right') ox = tx - totalW;
    let oy = ty;
    if (this.textBaseline === 'middle') oy = ty - (size / 2);
    else if (this.textBaseline === 'alphabetic') oy = ty - size * 0.78;
    else if (this.textBaseline === 'top') oy = ty;
    const [r, g, b, a] = parseColor(this.fillStyle);
    const alpha = Math.round(a * this.globalAlpha);
    const color = [r, g, b, alpha];
    let cx = ox;
    for (const ch of text) {
      const glyph = GLYPHS[ch] ?? GLYPHS[' '];
      for (let row = 0; row < 7; row++) {
        const bits = glyph[row];
        for (let col = 0; col < 5; col++) {
          if (bits & (1 << (4 - col))) {
            this._fillPoly(
              [
                [cx + col * scale, oy + row * scale],
                [cx + (col + 1) * scale, oy + row * scale],
                [cx + (col + 1) * scale, oy + (row + 1) * scale],
                [cx + col * scale, oy + (row + 1) * scale],
              ],
              color,
            );
          }
        }
      }
      cx += 6 * scale;
    }
  }
}

// ---- minimal PNG encoder (RGBA, filter 0, zlib) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

export function encodePng(canvas) {
  const { width, height, buf } = canvas;
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    Buffer.from(buf.buffer, y * width * 4, width * 4).copy(raw, y * (1 + width * 4) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
