// Procedurally drawn nature wallpapers — no image files, no network.
// Every scene can be rendered "painted" (soft colour) or "sketch" (pencil on paper
// with a light watercolour wash). A seed makes each day's picture unique but stable.

const TAU = Math.PI * 2;
const PAPER = '#f4efe4';

export const SCENES = [
  {
    id: 'alpine', name: 'Alpine Dawn',
    sky: ['#7f9fcf', '#f3c4a9', '#fde7cc'],
    sun: { x: 0.72, y: 0.40, r: 0.045, color: '#fff6e3', glow: '#ffd9a8' },
    layers: [
      { kind: 'ridge', base: 0.50, amp: 0.17, freq: 1.1, rough: 0.55, sharp: true, color: '#aebbd4' },
      { kind: 'ridge', base: 0.60, amp: 0.13, freq: 1.5, rough: 0.5, sharp: true, color: '#8496b9' },
      { kind: 'ridge', base: 0.70, amp: 0.07, freq: 2.2, rough: 0.5, color: '#5b6d93' },
      { kind: 'trees', base: 0.80, amp: 0.035, freq: 2.5, rough: 0.5, color: '#34445f', size: 0.06, density: 0.55 },
      { kind: 'trees', base: 0.93, amp: 0.025, freq: 3, rough: 0.5, color: '#1c2638', size: 0.11, density: 0.7 },
    ],
  },
  {
    id: 'pines', name: 'Misty Pines',
    sky: ['#a9c8bb', '#dde9d6', '#f4f0df'],
    sun: { x: 0.28, y: 0.30, r: 0.055, color: '#fffbea', glow: '#fff3c4' },
    layers: [
      { kind: 'ridge', base: 0.52, amp: 0.08, freq: 1, rough: 0.5, color: '#b9cfc1' },
      { kind: 'trees', base: 0.60, amp: 0.05, freq: 1.4, rough: 0.5, color: '#9bb9a8', size: 0.05, density: 0.8 },
      { kind: 'trees', base: 0.70, amp: 0.05, freq: 1.8, rough: 0.5, color: '#729a86', size: 0.07, density: 0.75 },
      { kind: 'trees', base: 0.82, amp: 0.04, freq: 2.2, rough: 0.5, color: '#46705c', size: 0.10, density: 0.7 },
      { kind: 'trees', base: 0.96, amp: 0.03, freq: 2.6, rough: 0.5, color: '#223b30', size: 0.16, density: 0.65 },
    ],
  },
  {
    id: 'lake', name: 'Still Lake',
    sky: ['#55679e', '#d99aa5', '#ffd4a3'],
    sun: { x: 0.5, y: 0.47, r: 0.05, color: '#fff1d6', glow: '#ffc48a' },
    water: { at: 0.64, tint: '#3d4a78' },
    layers: [
      { kind: 'ridge', base: 0.52, amp: 0.15, freq: 1.2, rough: 0.55, sharp: true, color: '#8b7da6' },
      { kind: 'ridge', base: 0.59, amp: 0.07, freq: 1.8, rough: 0.5, color: '#5d5583' },
      { kind: 'trees', base: 0.645, amp: 0.012, freq: 2, rough: 0.5, color: '#332f52', size: 0.045, density: 0.6 },
    ],
  },
  {
    id: 'aurora', name: 'Northern Lights', night: true,
    sky: ['#070b1d', '#112244', '#1e3d5c'],
    stars: true,
    aurora: [
      { y: 0.30, amp: 0.06, h: 0.24, color: '94,242,176' },
      { y: 0.24, amp: 0.05, h: 0.16, color: '124,200,255' },
      { y: 0.36, amp: 0.04, h: 0.12, color: '179,136,255' },
    ],
    layers: [
      { kind: 'ridge', base: 0.70, amp: 0.12, freq: 1.3, rough: 0.55, sharp: true, color: '#1a2840' },
      { kind: 'trees', base: 0.83, amp: 0.03, freq: 2, rough: 0.5, color: '#0d1628', size: 0.08, density: 0.6 },
      { kind: 'trees', base: 0.96, amp: 0.02, freq: 3, rough: 0.5, color: '#050a14', size: 0.14, density: 0.7 },
    ],
  },
  {
    id: 'dunes', name: 'Desert Hush',
    sky: ['#e3a07e', '#f8d3b0', '#fdeedb'],
    sun: { x: 0.24, y: 0.36, r: 0.06, color: '#fff7ea', glow: '#ffd6a6' },
    layers: [
      { kind: 'ridge', base: 0.62, amp: 0.06, freq: 0.6, rough: 0.25, color: '#eab78f' },
      { kind: 'ridge', base: 0.72, amp: 0.07, freq: 0.8, rough: 0.25, color: '#d9935f' },
      { kind: 'ridge', base: 0.84, amp: 0.06, freq: 1.0, rough: 0.25, color: '#b86f45' },
      { kind: 'ridge', base: 0.95, amp: 0.04, freq: 1.2, rough: 0.25, color: '#8a4d2f' },
    ],
  },
  {
    id: 'meadow', name: 'Rolling Meadow',
    sky: ['#7fbbe8', '#c6e4f7', '#f1f9fd'],
    sun: { x: 0.82, y: 0.18, r: 0.04, color: '#fffdf2', glow: '#fff7cf' },
    clouds: true,
    layers: [
      { kind: 'ridge', base: 0.62, amp: 0.06, freq: 0.9, rough: 0.35, color: '#b5d6a0' },
      { kind: 'ridge', base: 0.72, amp: 0.07, freq: 1.1, rough: 0.35, color: '#8fc27c' },
      { kind: 'trees', base: 0.83, amp: 0.05, freq: 1.3, rough: 0.35, color: '#64a15d', size: 0.07, density: 0.12 },
      { kind: 'ridge', base: 0.95, amp: 0.05, freq: 1.5, rough: 0.35, color: '#3e7c45' },
    ],
  },
];

/* ---------- helpers ---------- */

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function withAlpha(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const ink = (a) => `rgba(48,44,40,${a})`;

function ridgeLine(W, H, r, L) {
  const step = Math.max(3, W / 320);
  const waves = [];
  for (let k = 0; k < 5; k++) {
    waves.push({ f: (L.freq || 1) * (k + 1) * (0.7 + r() * 0.6), p: r() * TAU, a: Math.pow(L.rough ?? 0.5, k) });
  }
  const norm = waves.reduce((s, w) => s + w.a, 0);
  const pts = [];
  for (let x = -step; x <= W + step; x += step) {
    const t = (x / W) * TAU;
    let v = 0;
    waves.forEach((w, k) => {
      let s = Math.sin(t * w.f + w.p);
      if (L.sharp && k < 2) s = 1 - 2 * Math.abs(Math.cos(t * w.f * 0.5 + w.p)); // cusped peaks
      v += s * w.a;
    });
    pts.push([x, H * L.base - (v / norm) * L.amp * H]);
  }
  return { pts, step };
}

function yAt(R, x) {
  const f = (x + R.step) / R.step;
  const i = Math.max(0, Math.min(R.pts.length - 2, Math.floor(f)));
  const t = Math.min(1, Math.max(0, f - i));
  return R.pts[i][1] * (1 - t) + R.pts[i + 1][1] * t;
}

function pencil(env, pts, alpha, width, passes = 2) {
  const { ctx, r, u } = env;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let p = 0; p < passes; p++) {
    const ox = (r() - 0.5) * 1.6 * u, oy = (r() - 0.5) * 1.6 * u;
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const jx = x + ox + (r() - 0.5) * 0.8 * u;
      const jy = y + oy + (r() - 0.5) * 0.8 * u;
      if (i) ctx.lineTo(jx, jy); else ctx.moveTo(jx, jy);
    });
    ctx.strokeStyle = ink(alpha * (p ? 0.55 : 1));
    ctx.lineWidth = width * u * (p ? 0.7 : 1);
    ctx.stroke();
  }
}

function sketchPath(env, path, alpha, width) {
  const { ctx, r, u } = env;
  for (let p = 0; p < 2; p++) {
    ctx.save();
    ctx.translate((r() - 0.5) * 1.4 * u, (r() - 0.5) * 1.4 * u);
    ctx.strokeStyle = ink(alpha * (p ? 0.5 : 1));
    ctx.lineWidth = width * u * (p ? 0.7 : 1);
    ctx.stroke(path);
    ctx.restore();
  }
}

/* ---------- scene parts ---------- */

function drawSky(env) {
  const { ctx, W, H, sc, sketch, r, u } = env;
  const [top, mid, hor] = sc.sky;
  if (!sketch) {
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.8);
    g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, hor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.8);
  g.addColorStop(0, withAlpha(top, sc.night ? 0.55 : 0.24));
  g.addColorStop(1, withAlpha(hor, sc.night ? 0.25 : 0.08));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    const y = H * (0.08 + r() * 0.4), x = W * r(), len = W * (0.05 + r() * 0.12);
    pencil(env, [[x, y], [x + len * 0.5, y + (r() - 0.5) * 4 * u], [x + len, y + (r() - 0.5) * 4 * u]], 0.1 + r() * 0.1, 0.8, 1);
  }
}

function drawStars(env) {
  const { ctx, W, H, r, sketch, u } = env;
  const count = sketch ? 90 : 280;
  for (let i = 0; i < count; i++) {
    const x = r() * W, y = r() * H * 0.62, s = (0.3 + r() * 1.1) * u;
    if (sketch) {
      ctx.strokeStyle = ink(0.35 + r() * 0.3);
      ctx.lineWidth = 0.7 * u;
      ctx.beginPath();
      ctx.moveTo(x - s * 2, y); ctx.lineTo(x + s * 2, y);
      ctx.moveTo(x, y - s * 2); ctx.lineTo(x, y + s * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.7})`;
      ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
    }
  }
}

function drawAurora(env) {
  const { ctx, W, H, r, sketch, u, sc } = env;
  ctx.save();
  if (!sketch) ctx.globalCompositeOperation = 'lighter';
  for (const b of sc.aurora) {
    const ph = r() * TAU, ph2 = r() * TAU;
    const step = sketch ? 6 * u : 3;
    for (let x = 0; x < W; x += step) {
      const t = x / W;
      const y = H * (b.y + Math.sin(t * TAU * 1.3 + ph) * b.amp + Math.sin(t * TAU * 3.1 + ph2) * b.amp * 0.35);
      const hh = H * b.h * (0.55 + 0.45 * Math.sin(t * TAU * 5 + ph2) ** 2);
      if (sketch) {
        ctx.strokeStyle = `rgba(${b.color},${0.18 + r() * 0.2})`;
        ctx.lineWidth = 1.1 * u;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (r() - 0.5) * 3 * u, y - hh * (0.4 + 0.6 * r()));
        ctx.stroke();
      } else {
        const g = ctx.createLinearGradient(0, y - hh, 0, y + hh * 0.15);
        g.addColorStop(0, `rgba(${b.color},0)`);
        g.addColorStop(0.75, `rgba(${b.color},0.2)`);
        g.addColorStop(1, `rgba(${b.color},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x, y - hh, step, hh * 1.15);
      }
    }
  }
  ctx.restore();
}

function drawSun(env) {
  const { ctx, W, H, sc, sketch, r, u } = env;
  const { x: sx, y: sy, r: sr, color, glow } = sc.sun;
  const x = sx * W, y = sy * H, R = sr * Math.min(W, H * 1.6);
  if (!sketch) {
    const g = ctx.createRadialGradient(x, y, R * 0.5, x, y, R * 6);
    g.addColorStop(0, withAlpha(glow, 0.6));
    g.addColorStop(1, withAlpha(glow, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    return;
  }
  ctx.fillStyle = 'rgba(255,214,150,0.35)';
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
  const pts = [];
  for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU; pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); }
  pencil(env, pts, 0.5, 1);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + r() * 0.2;
    pencil(env, [[x + Math.cos(a) * R * 1.35, y + Math.sin(a) * R * 1.35], [x + Math.cos(a) * R * 1.7, y + Math.sin(a) * R * 1.7]], 0.3, 0.8, 1);
  }
}

function drawClouds(env) {
  const { ctx, W, H, r, sketch, u } = env;
  for (let c = 0; c < 5; c++) {
    const cx = W * (0.05 + r() * 0.9), cy = H * (0.1 + r() * 0.22), s = W * (0.05 + r() * 0.06);
    const puffs = [];
    for (let k = 0; k < 6; k++) {
      puffs.push([cx + (k - 2.5) * s * 0.3, cy - Math.sin((k / 5) * Math.PI) * s * 0.18 - r() * s * 0.05, s * (0.13 + Math.sin((k / 5) * Math.PI) * 0.12 + r() * 0.04)]);
    }
    // One merged shape (puffs + flat base) so overlapping puffs don't show as grey bubbles.
    const shape = new Path2D();
    puffs.forEach(([px, py, pr]) => { shape.moveTo(px + pr, py); shape.arc(px, py, pr, 0, TAU); });
    const left = puffs[0][0], right = puffs[puffs.length - 1][0];
    shape.rect(left, cy - s * 0.12, right - left, s * 0.2);
    if (!sketch) {
      const g = ctx.createLinearGradient(0, cy - s * 0.5, 0, cy + s * 0.1);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(1, 'rgba(232,240,248,0.85)');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
    }
    ctx.fill(shape);
    if (sketch) {
      puffs.forEach(([px, py, pr]) => {
        const pts = [];
        for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; pts.push([px + Math.cos(a) * pr, py + Math.sin(a) * pr]); }
        pencil(env, pts, 0.32, 0.8);
      });
    }
  }
}

function pine(env, x, y, w, h, color) {
  const { ctx, sketch, u, r } = env;
  const tiers = 3;
  const right = [];
  for (let i = 1; i <= tiers; i++) {
    const ty = y - h + (h * i) / tiers;
    const tw = (w * (0.45 + (0.55 * i) / tiers)) / 2;
    right.push([tw, ty]);
    if (i < tiers) right.push([tw * 0.45, ty]);
  }
  const p = new Path2D();
  p.moveTo(x, y - h);
  right.forEach(([dx, yy]) => p.lineTo(x + dx, yy));
  [...right].reverse().forEach(([dx, yy]) => p.lineTo(x - dx, yy));
  p.closePath();

  if (!sketch) {
    ctx.fillStyle = color;
    ctx.fill(p);
    return;
  }
  ctx.fillStyle = PAPER; ctx.fill(p);
  ctx.fillStyle = withAlpha(color, 0.22); ctx.fill(p);
  sketchPath(env, p, 0.55, 0.8);
  ctx.strokeStyle = ink(0.25);
  ctx.lineWidth = 0.6 * u;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const t = 0.3 + r() * 0.6;
    const yy = y - h + h * t;
    ctx.moveTo(x + w * 0.05, yy);
    ctx.lineTo(x + w * 0.05 + w * 0.3 * t, yy + h * 0.06);
  }
  ctx.stroke();
}

function drawTrees(env, R, L) {
  const { W, H, r } = env;
  const size = L.size * H;
  let x = -r() * size;
  while (x < W + size) {
    const h = size * (0.65 + r() * 0.7);
    const w = h * (0.32 + r() * 0.1);
    if (r() < L.density) pine(env, x, yAt(R, x) + h * 0.08, w, h, L.color);
    x += w * (0.55 + r() * 0.7);
  }
}

function hatch(env, R, depth) {
  const { ctx, W, H, r, u } = env;
  const gap = Math.max(2.5, (9 - depth * 5) * u * 1.2);
  ctx.lineWidth = 0.7 * u;
  ctx.strokeStyle = ink(0.16 + depth * 0.22);
  ctx.beginPath();
  for (let x = 0; x < W; x += gap * (0.7 + r() * 0.6)) {
    const y = yAt(R, x) + (1 + r() * 3) * u;
    const slope = yAt(R, x + 2) - yAt(R, x - 2);
    const len = H * (0.012 + depth * 0.04) * (0.4 + r()) * (slope > 0 ? 1.6 : 0.6);
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.45, y + len);
  }
  ctx.stroke();
}

function drawLayer(env, L, depth) {
  const { ctx, W, H, r, sketch } = env;
  const R = ridgeLine(W, H, r, L);
  const path = new Path2D();
  path.moveTo(R.pts[0][0], R.pts[0][1]);
  for (const [x, y] of R.pts) path.lineTo(x, y);
  path.lineTo(W + 20, H + 20);
  path.lineTo(-20, H + 20);
  path.closePath();

  if (!sketch) {
    ctx.fillStyle = L.color;
    ctx.fill(path);
    const g = ctx.createLinearGradient(0, H * (L.base - L.amp), 0, H);
    g.addColorStop(0, 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = g;
    ctx.fill(path);
  } else {
    ctx.fillStyle = PAPER; ctx.fill(path);
    ctx.fillStyle = withAlpha(L.color, 0.16 + depth * 0.14); ctx.fill(path);
    pencil(env, R.pts, 0.45 + depth * 0.35, 0.8 + depth * 0.7);
    hatch(env, R, depth);
  }
  if (L.kind === 'trees') drawTrees(env, R, L);
}

function drawWater(env) {
  const { ctx, W, H, canvas, dpr, sc, sketch, r, u } = env;
  const wy = H * sc.water.at;
  const sy = Math.round(wy * dpr);
  const mh = Math.min(sy, canvas.height - sy);

  // Copy what's above the waterline, then draw it flipped below as a reflection.
  const tmp = document.createElement('canvas');
  tmp.width = canvas.width; tmp.height = Math.max(1, mh);
  tmp.getContext('2d').drawImage(canvas, 0, sy - mh, canvas.width, mh, 0, 0, canvas.width, mh);

  ctx.fillStyle = sketch ? PAPER : sc.water.tint;
  ctx.fillRect(0, wy, W, H - wy);

  ctx.save();
  ctx.setTransform(1, 0, 0, -1, 0, sy * 2);
  ctx.globalAlpha = sketch ? 0.3 : 0.6;
  ctx.drawImage(tmp, 0, sy - mh);
  ctx.restore();

  const g = ctx.createLinearGradient(0, wy, 0, H);
  g.addColorStop(0, withAlpha(sc.water.tint, sketch ? 0.06 : 0.25));
  g.addColorStop(1, withAlpha(sc.water.tint, sketch ? 0.18 : 0.75));
  ctx.fillStyle = g;
  ctx.fillRect(0, wy, W, H - wy);

  const sunX = sc.sun ? sc.sun.x * W : W / 2;
  for (let i = 0; i < 110; i++) {
    const y = wy + Math.pow(r(), 1.4) * (H - wy);
    const nearSun = r() < 0.5;
    const x = nearSun ? sunX + (r() - 0.5) * W * 0.12 : r() * W;
    const len = (12 + r() * 50) * u * (0.5 + (y - wy) / (H - wy));
    if (sketch) {
      pencil(env, [[x, y], [x + len, y + (r() - 0.5) * u]], 0.18 + r() * 0.15, 0.7, 1);
    } else {
      ctx.fillStyle = `rgba(255,240,220,${nearSun ? 0.12 + r() * 0.25 : 0.04 + r() * 0.08})`;
      ctx.fillRect(x, y, len, Math.max(1, u));
    }
  }
}

function drawGrain(env) {
  const { ctx, W, H, sketch, r } = env;
  const size = 160;
  const pc = document.createElement('canvas');
  pc.width = pc.height = size;
  const pctx = pc.getContext('2d');
  const img = pctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() < 0.5 ? 0 : 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = r() * (sketch ? 22 : 12);
  }
  pctx.putImageData(img, 0, 0);
  ctx.fillStyle = ctx.createPattern(pc, 'repeat');
  ctx.fillRect(0, 0, W, H);

  if (sketch) {
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(120,100,70,0)');
    v.addColorStop(1, 'rgba(120,100,70,0.16)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }
}

/* ---------- public ---------- */

export function sceneById(id) {
  return SCENES.find((s) => s.id === id) || SCENES[0];
}

export function drawScene(canvas, { scene, style = 'painted', seed = 1, width, height }) {
  const sc = sceneById(scene);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.max(1, Math.round(width));
  const H = Math.max(1, Math.round(height));
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const env = {
    ctx, canvas, dpr, W, H, sc,
    r: mulberry32(seed >>> 0),
    sketch: style === 'sketch',
    u: Math.max(0.4, H / 900),
  };

  drawSky(env);
  if (sc.stars) drawStars(env);
  if (sc.aurora) drawAurora(env);
  if (sc.sun) drawSun(env);
  if (sc.clouds) drawClouds(env);
  const n = sc.layers.length;
  sc.layers.forEach((L, i) => drawLayer(env, L, n > 1 ? i / (n - 1) : 1));
  if (sc.water) drawWater(env);
  drawGrain(env);
}
