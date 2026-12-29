// Drawing only. World units: y=0 is the middle of the counter, up is negative,
// the stove sits at x=0 and the tea tray at GX.
const cv = document.getElementById('scene');
let c = cv.getContext('2d'); // only outline() swaps it, for a moment
const GX = 440, RX = 138, RY = 50, RIM = -138, STOVE_Y = -52;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const rgb = (a, o = 1) => `rgba(${a.map(v => v | 0)},${o})`;
const WHITE = [255, 250, 238];

function shape(fill, fn) { c.beginPath(); fn(); c.fillStyle = fill; c.fill(); }
function line(col, w, fn) { c.beginPath(); fn(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
const oval = (x, y, rx, ry, fill) => shape(fill, () => c.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), 0, 0, TAU));
const box = (x, y, w, h, r, fill) => shape(fill, () => c.roundRect(x, y, w, h, r));
function grad(x0, y0, x1, y1, ...stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s)); return g;
}
function glow(x, y, r, col, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgb(col, a)); g.addColorStop(1, rgb(col, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
// A soft green edge around whatever `draw` paints, made once and kept. The middle is left clear.
const outlines = {}, NEXT = [146, 222, 100];
function outline(id, x, y, w, h, draw) { // x, y, w, h: a box around the thing, in the units it is drawn in
  const m = 14, q = 2, sheet = () => { const o = document.createElement('canvas'); o.width = (w + m * 2) * q; o.height = (h + m * 2) * q; return o; };
  if (!outlines[id]) {
    const was = c, solid = sheet(), edge = sheet(), e = edge.getContext('2d');
    c = solid.getContext('2d'); c.scale(q, q); c.translate(m - x, m - y); draw();
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = rgb(NEXT); c.fillRect(0, 0, solid.width, solid.height); c = was;
    for (const [r, a] of [[11, .035], [7, .07], [3.5, .5]]) { e.globalAlpha = a; for (let i = 0; i < 20; i++) e.drawImage(solid, Math.cos(i / 20 * TAU) * r * q, Math.sin(i / 20 * TAU) * r * q); }
    e.globalAlpha = 1; e.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 3; i++) e.drawImage(solid, 0, 0);
    outlines[id] = edge;
  }
  c.drawImage(outlines[id], x - m, y - m, w + m * 2, h + m * 2);
}
const brass = (x0, x1) => grad(x0, 0, x1, 0, [0, '#9c5a1c'], [.16, '#f3c464'], [.3, '#ffe7a6'], [.42, '#e2a440'], [.75, '#b06b22'], [1, '#6f3a12']);
const steel = (x0, x1) => grad(x0, 0, x1, 0, [0, '#8d9a9c'], [.25, '#f3f6f2'], [.5, '#b9c4c4'], [.8, '#7d8a8d'], [1, '#56656a']);

/* ---------- room ---------- */
function archPath(x, w, base, spring, rise) {
  c.moveTo(x - w, base); c.lineTo(x - w, spring);
  const n = 7; let px = x - w, py = spring;
  for (let i = 1; i <= n; i++) {
    const a = Math.PI - i / n * Math.PI, nx = x + Math.cos(a) * w, ny = spring - Math.sin(a) * rise;
    const mx = (px + nx) / 2 - x, my = (py + ny) / 2 - spring;
    c.quadraticCurveTo(x + mx * 1.2, spring + my * 1.26 - 6, nx, ny); px = nx; py = ny;
  }
  c.lineTo(x + w, base); c.closePath();
}
const drops = Array.from({ length: 150 }, (_, i) => ({ x: hash(i) * 640 - 320, y: hash(i + 300), z: .4 + hash(i + 600) * .6 }));
const beads = Array.from({ length: 26 }, (_, i) => ({ x: hash(i + 50) * 460 - 230, y: hash(i + 90), v: hash(i + 130), r: 2 + hash(i + 170) * 3 }));

function hill(base, amp, seed, fill) {
  shape(fill, () => {
    c.moveTo(-290, -330);
    for (let x = -290; x <= 290; x += 20) c.lineTo(x, base - amp * (.5 + .5 * Math.sin(x * .011 + seed)) - amp * .3 * Math.sin(x * .027 + seed * 3));
    c.lineTo(290, -330);
  });
}
function palm(x, y, h, col) {
  line(col, 7, () => { c.moveTo(x, y); c.quadraticCurveTo(x + h * .1, y - h * .5, x + h * .02, y - h); });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + .3, sw = calm ? 0 : Math.sin(T * .9 + i + x) * 4, tx = x + Math.cos(a) * h * .4, ty = y - h + Math.sin(a) * h * .2 + 14 + sw;
    shape(col, () => { c.moveTo(x + h * .02, y - h); c.quadraticCurveTo((x + tx) / 2, y - h - 26 + sw, tx, ty); c.quadraticCurveTo((x + tx) / 2, y - h - 6 + sw, x + h * .02, y - h); });
  }
}
function drawWindow() {
  shape('#b73a62', () => archPath(0, 276, -322, -610, 176));
  shape('#8a2147', () => archPath(6, 254, -322, -606, 158));
  c.save(); c.beginPath(); archPath(0, 248, -330, -606, 150); c.clip();
  c.fillStyle = grad(0, -780, 0, -330, '#2c6f7c', '#6fa7a2', '#f0c49b'); c.fillRect(-260, -800, 520, 480);
  hill(-452, 70, 1, '#79a9a0'); hill(-412, 56, 3.4, '#4b8a85');
  for (const [x, y, w, h, l] of [[-150, -404, 64, 60, 1], [-84, -392, 46, 44, 0], [90, -398, 72, 52, 1], [168, -388, 50, 66, 1]]) {
    box(x, y, w, h + 60, 2, '#2f6a69'); shape('#255656', () => { c.moveTo(x - 6, y); c.lineTo(x + w / 2, y - 20); c.lineTo(x + w + 6, y); });
    if (l) { glow(x + w * .5, y + 22, 40, [255, 196, 96], .45); box(x + w * .5 - 7, y + 14, 14, 17, 1, '#ffd98a'); }
  }
  hill(-352, 34, 5, '#1f5553'); palm(-196, -330, 210, '#174645'); palm(212, -330, 165, '#174645');
  c.lineCap = 'round';
  for (const d of drops) {
    const y = calm ? d.y : (d.y + T * (1.1 + d.z * .7)) % 1, yy = -800 + y * 500, xx = d.x + y * 30;
    line(`rgba(232,248,244,${.24 + d.z * .36})`, d.z * 2.1, () => { c.moveTo(xx, yy); c.lineTo(xx + 2.4, yy + 26 * d.z); });
  }
  for (const b of beads) { // drops creeping down the glass
    const y = calm ? b.y : (b.y + T * .012 * (1 + b.v * 3)) % 1, yy = -760 + y * 430;
    line('rgba(255,255,255,.13)', b.r * .8, () => { c.moveTo(b.x, yy - 40 * b.v); c.lineTo(b.x, yy); });
    oval(b.x, yy, b.r, b.r * 1.3, 'rgba(255,255,255,.5)');
  }
  for (const x of [-166, -83, 0, 83, 166]) line('#8a2147', 6, () => { c.moveTo(x, -800); c.lineTo(x, -330); });
  line('#8a2147', 7, () => { c.moveTo(-250, -600); c.lineTo(250, -600); });
  c.restore();
  box(-300, -338, 600, 22, 4, '#cf5179'); box(-300, -320, 600, 9, 3, '#7a1c3d');
  // Marigold garland
  for (const s of [-1, 1]) for (let i = 0; i <= 17; i++) {
    const t = i / 17, x = s * lerp(0, 268, t), y = -792 + Math.sin(t * Math.PI) * 74 + t * 150;
    const col = i % 3 ? '#f79a1e' : '#ffc53d'; oval(x, y, 13, 12, col); oval(x - 2, y - 3, 7, 6, i % 3 ? '#ffb84a' : '#ffe08a'); oval(x + 1, y, 3, 3, '#d86f0f');
  }
  // Tulsi pot on the sill
  shape(grad(-252, 0, -190, 0, '#e58a55', '#a64a26'), () => { c.moveTo(-250, -382); c.lineTo(-192, -382); c.lineTo(-200, -338); c.lineTo(-242, -338); });
  box(-255, -390, 68, 12, 3, '#d3703f');
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI * (.08 + .84 * hash(i + 7)), r = 26 + 44 * hash(i + 31), sw = calm ? 0 : Math.sin(T + i) * 1.5;
    const x = -221 + Math.cos(a) * r * .8 + sw, y = -390 + Math.sin(a) * r;
    line('#2d6b34', 2, () => { c.moveTo(-221, -388); c.lineTo(x, y); });
    c.save(); c.translate(x, y); c.rotate(a); oval(0, 0, 13, 7, i % 2 ? '#4f9a43' : '#75b954'); c.restore();
  }
}
function jar(x, y, w, h, fill, lid, seed) {
  box(x, y - h, w, h, 8, 'rgba(214,240,232,.34)');
  box(x + 4, y - h * .74, w - 8, h * .74 - 4, 6, fill);
  for (let i = 0; i < 12; i++) oval(x + 9 + hash(seed + i) * (w - 18), y - 9 - hash(seed + i + 40) * h * .56, 2.6, 2.6, 'rgba(255,255,255,.22)');
  box(x + 7, y - h + 8, 5, h - 18, 3, 'rgba(255,255,255,.55)'); box(x + 3, y - h - 11, w - 6, 15, 4, lid);
}
function tin(x, y, w, h, col, dark) {
  box(x, y - h, w, h, 4, grad(x, 0, x + w, 0, dark, [.25, col], [.7, col], dark)); box(x - 2, y - h - 9, w + 4, 14, 4, dark);
  oval(x + w / 2, y - h * .47, w * .33, h * .25, '#fff1da'); oval(x + w / 2, y - h * .47, w * .15, h * .12, col);
  box(x, y - 13, w, 4, 0, '#f8ab25'); box(x, y - h + 10, w, 4, 0, '#f8ab25');
}
function shelf(x, w) {
  box(x + 10, -400, w - 20, 26, 0, 'rgba(4,40,42,.35)'); box(x, -412, w, 16, 3, '#cf5179'); box(x, -399, w, 6, 2, '#7a1c3d');
  for (const b of [x + 34, x + w - 46]) shape('#8a2147', () => { c.moveTo(b, -394); c.lineTo(b + 12, -394); c.lineTo(b + 12, -366); c.quadraticCurveTo(b + 10, -384, b, -386); });
}
function drawRoom(L, Rr, top) {
  c.fillStyle = grad(0, -900, 0, -50, '#0c4b4e', '#137070'); c.fillRect(L, top, Rr - L, -40 - top);
  // Glazed tile splashback
  const s = 70;
  for (let i = Math.floor(L / s); i * s < Rr; i++) for (let j = 0; j < 4; j++) {
    const x = i * s, y = -322 + j * s, h = hash(i * 7 + j * 31 + 500);
    box(x + 1.5, y + 1.5, s - 3, s - 3, 3, rgb(mix([19, 116, 114], [38, 146, 138], h)));
    line('rgba(210,255,240,.2)', 2, () => { c.moveTo(x + 6, y + s - 9); c.lineTo(x + 6, y + 6); c.lineTo(x + s - 10, y + 6); });
    if ((i + j) % 2 === 0) {
      for (let k = 0; k < 4; k++) { c.save(); c.translate(x + s / 2, y + s / 2); c.rotate(k * Math.PI / 2 + Math.PI / 4); oval(12, 0, 11, 6, '#e8f2df'); c.restore(); }
      oval(x + s / 2, y + s / 2, 4, 4, '#f8ab25');
    }
  }
  drawWindow();
  shelf(-770, 420); shelf(350, 420);
  jar(-748, -412, 66, 92, '#e7a01e', '#b06b22', 1); jar(-672, -412, 66, 92, '#c23a22', '#b06b22', 2);
  jar(-596, -412, 66, 92, '#7c8f3c', '#b06b22', 3); tin(-514, -412, 62, 108, '#f8ab25', '#c9750f'); jar(-438, -412, 66, 74, '#7a4526', '#b06b22', 4);
  tin(372, -412, 72, 118, '#cf5179', '#8a2147'); tin(454, -412, 60, 88, '#2a9a93', '#0f5a5a');
  for (let i = 0; i < 4; i++) shape(steel(536, 596), () => { const y = -412 - i * 20; c.moveTo(536, y - 58); c.lineTo(596, y - 58); c.lineTo(589, y); c.lineTo(543, y); });
  jar(620, -412, 60, 82, '#f3e6cb', '#cf5179', 5); jar(690, -412, 60, 82, '#5b2f1a', '#cf5179', 6);
  // Hanging lamps
  for (const x of [-560, 560]) {
    line('#3b2414', 3, () => { c.moveTo(x, top - 10); c.lineTo(x, -742); });
    glow(x, -660, 260, [255, 200, 110], .34);
    shape(brass(x - 62, x + 62), () => { c.moveTo(x - 62, -680); c.quadraticCurveTo(x - 54, -742, x, -748); c.quadraticCurveTo(x + 54, -742, x + 62, -680); });
    oval(x, -680, 62, 9, '#7a4317'); oval(x, -677, 26, 9, '#fff0c0');
  }
  // Counter, running on towards you
  c.fillStyle = grad(0, -50, 0, 420, '#cbb9a1', '#f0e4cf'); c.fillRect(L, -50, Rr - L, 1500);
  for (let i = Math.floor(L / 34); i * 34 < Rr; i++) for (let j = 0; j < 14; j++) {
    const h = i * 17 + j * 91; oval(i * 34 + hash(h) * 34, -40 + (j + hash(h + 9)) * 36, 1.2 + hash(h + 4) * 2.4, 1 + hash(h + 7), hash(h + 5) > .5 ? 'rgba(122,84,60,.28)' : 'rgba(255,255,255,.75)');
  }
  c.fillStyle = 'rgba(60,30,30,.22)'; c.fillRect(L, -50, Rr - L, 9);
}

/* ---------- stove and pan ---------- */
function drawStove(flame, knob) {
  oval(12, 66, 214, 18, 'rgba(70,35,25,.28)');
  shape(grad(-190, 0, 190, 0, '#dfe6e2', '#aab8b8', '#77878a'), () => { c.moveTo(-172, -42); c.lineTo(172, -42); c.lineTo(192, 2); c.lineTo(-192, 2); });
  box(-192, 0, 384, 62, 8, grad(0, 0, 0, 62, '#55686c', '#2f4146')); box(-192, 0, 384, 5, 2, '#eef4f0');
  oval(0, -22, 92, 19, '#5e6e71'); oval(0, -25, 62, 13, '#26343a'); oval(0, -29, 50, 10, '#c08a3c'); oval(0, -31, 40, 7, '#7e5520');
  if (flame > .02) {
    glow(0, -40, 200, [255, 160, 80], .3 * flame);
    for (let i = 0; i < 17; i++) {
      const a = i / 17 * TAU, x = Math.cos(a) * 54, y = -31 + Math.sin(a) * 10, h = (25 + (calm ? 0 : 6 * Math.sin(T * 13 + i * 2.1) + 4 * Math.sin(T * 23 + i))) * flame, ox = Math.cos(a) * 13;
      shape('rgba(64,150,255,.72)', () => { c.moveTo(x - 7, y); c.quadraticCurveTo(x - 8 + ox * .4, y - h * .6, x + ox, y - h); c.quadraticCurveTo(x + 9 + ox * .4, y - h * .5, x + 7, y); });
      shape('rgba(205,240,255,.9)', () => { c.moveTo(x - 3, y); c.quadraticCurveTo(x - 3, y - h * .4, x + ox * .5, y - h * .55); c.quadraticCurveTo(x + 4, y - h * .3, x + 3, y); });
    }
  }
  for (const x of [-104, -40, 40, 104]) line('#1c272b', 8, () => { c.moveTo(x * 1.12, -14); c.lineTo(x * 1.08, -48); c.lineTo(x * .62, -50); });
  c.save(); c.translate(0, 32); oval(2, 3, 23, 23, '#1b292d'); oval(0, 0, 22, 22, '#e9efea'); oval(0, 0, 17, 17, '#c3cdca'); c.rotate(knob); box(-4, -21, 8, 42, 4, '#b73a62'); c.restore();
  if (flame > .1) oval(48, 32, 4, 4, '#ffb52e');
}

const flat = { cinnamon: () => { c.save(); c.rotate(.4); box(-26, -6, 52, 12, 5, '#a2582a'); line('#6d3315', 2.5, () => { c.moveTo(-24, 0); c.lineTo(24, 0); }); c.restore(); },
  clove: () => { line('#4a2413', 5, () => { c.moveTo(-9, 3); c.lineTo(5, -2); }); oval(8, -3, 5, 5, '#6b3419'); },
  tulsi: () => { oval(0, 0, 18, 8, '#4f9a43'); line('#2d6b34', 1.6, () => { c.moveTo(-16, 0); c.lineTo(17, 0); }); },
  fennel: () => { for (let i = 0; i < 5; i++) { c.save(); c.translate(hash(i) * 30 - 15, hash(i + 9) * 14 - 7); c.rotate(hash(i + 20) * 3); oval(0, 0, 6, 2.4, '#a9b35a'); c.restore(); } },
  pepper: () => { for (let i = 0; i < 4; i++) oval(hash(i + 3) * 30 - 15, hash(i + 13) * 14 - 7, 4.4, 4, '#2a1a14'); },
  crush: () => { for (let i = 0; i < 9; i++) oval(hash(i + 60) * 44 - 22, hash(i + 80) * 18 - 9, 5, 3.6, i % 3 ? '#e2b45c' : '#7fa848'); },
  sugar: () => { for (let i = 0; i < 12; i++) box(hash(i + 60) * 26 - 13, hash(i + 80) * 22 - 11, 4, 4, 1, '#fff'); } };

function liquidColour(s) {
  const strong = clamp(strength(s)), tea = mix([176, 212, 205], [116, 44, 14], clamp(strong * 1.3));
  const d = depth(s), chai = d < .62 ? mix([248, 230, 202], [192, 112, 50], d / .62) : mix([192, 112, 50], [104, 48, 20], (d - .62) / .38);
  return mix(tea, chai, clamp(s.milk / Math.max(s.water + s.milk, .01) * 4));
}
const fillOf = s => (.85 * (s.water + s.milk)) * (1 - .8 * s.poured);
const surfaceOff = s => { const o = 62 * (1 - fillOf(s)); return o - s.foam * (o + 40); };

function drawPan(s, fx) { // origin: centre of the base
  const body = () => { c.moveTo(-RX, RIM); c.bezierCurveTo(-RX, -70, -128, -22, -112, -8); c.bezierCurveTo(-70, 12, 70, 12, 112, -8); c.bezierCurveTo(128, -22, RX, -70, RX, RIM); };
  shape('#5a2c12', () => { c.moveTo(118, RIM + 12); c.lineTo(292, RIM - 6); c.quadraticCurveTo(306, RIM + 4, 292, RIM + 16); c.lineTo(122, RIM + 40); });
  line('#9a5a2c', 4, () => { c.moveTo(150, RIM + 14); c.lineTo(288, RIM); });
  shape(brass(-RX, RX), body);
  c.save(); c.beginPath(); body(); c.clip(); // hammered dimples
  for (let r = 0; r < 4; r++) for (let i = -7; i <= 7; i++) {
    const a = (i + (r % 2) * .5) / 7.5 * 1.45, x = Math.sin(a) * 134, y = RIM + 62 + r * 23 + Math.cos(a) * 9 - 9;
    oval(x, y, 8.5 * Math.cos(a) + 1, 8, 'rgba(92,44,10,.17)'); oval(x + 1, y + 2, 6 * Math.cos(a) + 1, 5, 'rgba(255,232,165,.24)');
  }
  c.fillStyle = 'rgba(80,30,10,.28)'; c.fillRect(-RX, -22, RX * 2, 34); c.restore();
  oval(0, RIM, RX, RY, '#7b4315'); oval(0, RIM + 3, RX - 7, RY - 4, grad(-RX, 0, RX, 0, '#5b2c0d', '#b97428', '#e8b04e'));

  line('#c98a34', 4, () => c.ellipse(0, RIM, RX, RY, 0, Math.PI, TAU));
  if (fillOf(s) > .004) {
    const y = RIM + surfaceOff(s), k = clamp(fillOf(s) * 14), rx = (RX - 8) * k, ry = (RY - 5) * k, col = liquidColour(s), hot = s.milk > .1;
    c.save(); c.beginPath(); c.moveTo(-RX - 22, RIM - 190); c.lineTo(-RX - 22, RIM - 8); c.lineTo(-RX + 6, RIM); c.ellipse(0, RIM, RX - 6, RY - 3, 0, Math.PI, 0, true); c.lineTo(RX + 22, RIM - 8); c.lineTo(RX + 22, RIM - 190); c.clip();
    if (y < RIM) { c.fillStyle = rgb(mix(col, [90, 40, 20], .22)); c.fillRect(-rx, y, rx * 2, RIM - y + 80); }
    oval(0, y, rx, ry, grad(-rx, y - ry, rx, y + ry, rgb(mix(col, WHITE, .24)), rgb(col), rgb(mix(col, [70, 24, 12], .2))));
    c.save(); c.beginPath(); c.ellipse(0, y, rx, ry, 0, 0, TAU); c.clip(); c.translate(0, y); c.scale(1, RY / RX);
    // Milk marbling, unwound by stirring
    if (s.marble > .02) for (let i = 0; i < 5; i++) line(rgb(WHITE, .75 * s.marble), 13 - i, () => {
      for (let t = 0; t < 26; t++) { const a = i * 1.26 + t * .13 + fx.spin, r = 18 + t * 4.1 + 7 * Math.sin(t * .6 + i); c[t ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } });
    if (fx.swirl > .1) for (let i = 0; i < 4; i++) line(rgb(WHITE, .1 * Math.min(fx.swirl, 3)), 4, () => c.arc(0, 0, 28 + i * 25, fx.spin + i * 1.7, fx.spin + i * 1.7 + 1.9));
    for (const r of fx.rings) line(rgb(mix(col, WHITE, .75), .6 * (1 - r.t)), 3, () => c.arc(r.x, 0, 6 + r.t * r.s, 0, TAU));
    for (let i = 0; i < s.leaves; i++) { // tea leaves
      const a = hash(i) * TAU + fx.spin * .8, r = Math.sqrt(hash(i + 200)) * 118; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(hash(i + 400) * 6);
      oval(0, 0, 4.2, 2.6, `rgba(50,20,10,${.9 - .5 * s.milk})`); c.restore(); }
    s.floats.forEach((k, i) => { const a = i * 2.4 + fx.spin * .7, r = 40 + 55 * hash(i + 11); c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a * .6); c.scale(1, 1.6); c.globalAlpha = .9; flat[k](); c.restore(); });
    for (const b of fx.bubbles) { const r = b.r * Math.min(1, b.t * 3); oval(b.x, b.y, r, r * 1.5, rgb(mix(col, WHITE, .5), .55)); line(rgb(WHITE, .7), 1.5, () => c.arc(b.x, b.y, r, 3.4, 5)); }
    c.restore();
    // Foam collar as the milk climbs
    if (hot && s.foam > .02) {
      const f = clamp(s.foam * 2);
      for (let i = 0; i < 54; i++) {
        const a = i / 54 * TAU + fx.spin * .1, q = 1 - .34 * hash(i + 77), r = (7 + 12 * hash(i + 21)) * f, wob = calm ? 0 : Math.sin(T * 2 + i) * 1.6;
        oval(Math.cos(a) * rx * q, y + Math.sin(a) * ry * q + wob, r, r * .72, rgb(mix(col, WHITE, .42 + .3 * hash(i + 5)), .92));
      }
    }
    c.restore();
  }
  line('#ffe7a6', 5, () => c.ellipse(0, RIM, RX, RY, 0, 0, Math.PI));
}
function drawSpoon(a, y) {
  const x = Math.cos(a) * 74, yy = y + Math.sin(a) * 26;
  line('#66757a', 11, () => { c.moveTo(x, yy - 6); c.lineTo(x * .5 + 120, yy - 235); }); line('#eef3ee', 5, () => { c.moveTo(x - 1, yy - 8); c.lineTo(x * .5 + 118, yy - 235); });
  oval(x, yy, 20, 8, 'rgba(255,250,235,.4)');
}
function stream(x0, y0, x1, y1, w, col) {
  const p = []; for (let i = 0; i <= 18; i++) { const t = i / 18, e = 1 - Math.pow(1 - t, 3); p.push([lerp(x0, x1, e), lerp(y0, y1, t * t * .55 + t * .45), w * (1 - .42 * t) + (calm ? 0 : Math.sin(t * 13 - T * 24) * w * .09)]); }
  shape(rgb(col), () => { p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0] - q[2], q[1])); p.reverse().forEach(q => c.lineTo(q[0] + q[2], q[1])); });
  line(rgb(mix(col, WHITE, .7), .8), w * .4, () => p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0] - q[2] * .4, q[1])));
}

/* ---------- things that hover over the pan; origin is the pouring lip ---------- */
const props = {
  water() { // copper lota
    const g = grad(0, 0, 150, 0, [0, '#8c3c1c'], [.25, '#ffb98a'], [.45, '#d9713f'], [1, '#6e2a14']);
    shape(g, () => { c.moveTo(0, 0); c.lineTo(104, 0); c.quadraticCurveTo(86, 18, 90, 34); c.bezierCurveTo(156, 60, 140, 142, 84, 150); c.lineTo(24, 150); c.bezierCurveTo(-32, 142, -48, 60, 16, 34); c.quadraticCurveTo(20, 18, 0, 0); });
    oval(52, 0, 53, 9, '#ffc9a0'); oval(52, 1, 45, 6, '#5d2210'); line('rgba(255,225,195,.55)', 3, () => { c.moveTo(-14, 84); c.quadraticCurveTo(52, 104, 120, 84); });
  },
  milk(tilt, used = 0, mark = 0) { // glass bottle; a faint line shows how far to pour
    box(-2, 60, 96, 150, 20, 'rgba(235,250,246,.5)'); shape('rgba(235,250,246,.55)', () => { c.moveTo(14, 0); c.lineTo(78, 0); c.lineTo(78, 30); c.lineTo(94, 76); c.lineTo(-2, 76); c.lineTo(14, 30); });
    box(5, 78 + 112 * used, 82, 125 - 112 * used, 14, '#fffaf0'); box(8, -3, 76, 9, 4, '#fff'); box(12, 88, 8, 92, 4, '#fff'); box(24, 118, 46, 40, 8, '#cf5179'); shape('#fff1da', () => { c.moveTo(47, 124); c.quadraticCurveTo(64, 146, 47, 152); c.quadraticCurveTo(30, 146, 47, 124); });
    if (mark) { const y = 78 + 112 * mark; line('rgba(122,28,61,.62)', 2.5, () => { c.moveTo(3, y); c.lineTo(20, y); c.moveTo(74, y); c.lineTo(89, y); }); line('rgba(122,28,61,.25)', 1.5, () => { c.moveTo(20, y); c.lineTo(74, y); }); }
  },
  tea() { // tea tin
    box(0, 0, 96, 142, 6, grad(0, 0, 96, 0, '#8a2147', [.28, '#e0608a'], [.7, '#cf5179'], '#7a1c3d')); box(-3, -4, 102, 12, 4, '#f8ab25'); box(0, 122, 96, 7, 0, '#f8ab25');
    oval(48, 68, 40, 34, '#fff1da'); c.fillStyle = '#7a1c3d'; c.font = '30px "Yatra One",Mukta,serif'; c.textAlign = 'center'; c.fillText('Chai', 48, 78);
  },
  sugar(k) {
    oval(24, 0, 34, 13, steel(-10, 58)); line('#7d8a8d', 11, () => { c.moveTo(52, 0); c.lineTo(178, -28); }); line('#eef3ee', 5, () => { c.moveTo(52, -2); c.lineTo(176, -30); });
    if (k < .3) { shape('#fff', () => { c.moveTo(-6, -2); c.quadraticCurveTo(24, -36, 54, -2); c.quadraticCurveTo(24, 8, -6, -2); }); for (let i = 0; i < 12; i++) box(2 + hash(i) * 42, -13 + hash(i + 4) * 10, 3, 3, 1, '#dfe4e0'); }
  }
};

/* ---------- mortar; origin is the middle of its foot ---------- */
function drawMortar(n, hit, live, amt, carried) {
  c.save(); if (!carried) oval(10, 58, 122, 17, 'rgba(70,35,25,.3)');
  shape(grad(-112, 0, 112, 0, '#6d787a', [.28, '#b4bdb9'], '#3d484c'), () => { c.moveTo(-112, -66); c.bezierCurveTo(-108, 0, -78, 26, -52, 34); c.lineTo(-66, 56); c.quadraticCurveTo(0, 72, 66, 56); c.lineTo(52, 34); c.bezierCurveTo(78, 26, 108, 0, 112, -66); });
  for (let i = 0; i < 46; i++) { const x = hash(i + 1) * 190 - 95, y = -34 + hash(i + 60) * 62; if (Math.abs(x) < 100 - y) oval(x, y, 2, 1.6, i % 2 ? 'rgba(255,255,255,.28)' : 'rgba(20,30,34,.3)'); }
  oval(0, -66, 112, 35, '#c3cbc6'); oval(0, -63, 95, 27, '#48545a'); oval(0, -54, 80, 18, '#364147');
  c.save(); c.beginPath(); c.moveTo(-95, -420); c.lineTo(-95, -63); c.ellipse(0, -63, 95, 27, 0, Math.PI, 0, true); c.lineTo(95, -420); c.clip();
  const pestle = () => {
    const y = -62 - (1 - hit) * (live ? 78 : 14), tx = live ? 28 : 58;
    shape(grad(-20, 0, 50, 0, '#8b9695', '#d5dbd4', '#59656a'), () => { c.moveTo(-24, y - 16); c.quadraticCurveTo(0, y + 16, 26, y - 12); c.lineTo(tx + 17, y - 170); c.quadraticCurveTo(tx + 2, y - 188, tx - 13, y - 172); });
  };
  if (!live && !carried) pestle(); // resting: tucked behind the ginger
  const br = clamp(n / 10), cnt = (9 + Math.min(n, 12) * 5) * amt | 0;
  for (let i = 0; i < cnt; i++) {
    const a = hash(i) * TAU, r = Math.sqrt(hash(i + 100)) * 66, sz = lerp(17, 5, br) * (.7 + hash(i + 200) * .6), jump = hit * 16 * hash(i + 300);
    c.save(); c.translate(Math.cos(a) * r, -57 + Math.sin(a) * r * .23 - jump); c.rotate(hash(i + 9) * 3 - 1.5);
    if (i % 3) { oval(0, 1.5, sz, sz * .62, '#a87532'); oval(0, 0, sz, sz * .58, '#ecc671'); } else { oval(0, 0, sz, sz * .52, '#7fa848'); line('#55772c', 1.5, () => { c.moveTo(-sz * .8, 0); c.lineTo(sz * .8, 0); }); }
    c.restore();
  }
  if (live) pestle();
  c.restore(); c.restore();
}

/* ---------- spice box and sugar bowl ---------- */
const WELLS = ['cinnamon', 'clove', 'tulsi', 'fennel', 'pepper'];
const wellAt = i => { const a = i / 5 * TAU - Math.PI / 2; return [Math.cos(a) * 52, Math.sin(a) * 34]; };
function drawDabba(x, y) {
  c.save(); c.translate(x, y); oval(7, 22, 90, 58, 'rgba(70,35,25,.3)');
  oval(0, 14, 86, 58, steel(-86, 86)); c.fillStyle = steel(-86, 86); c.fillRect(-86, 0, 172, 14); oval(0, 0, 86, 58, '#f3f6f2'); oval(0, 1, 80, 53, '#8d9a9c'); oval(0, 4, 78, 49, '#a9b5b5');
  WELLS.forEach((k, i) => {
    const [wx, wy] = wellAt(i); c.save(); c.translate(wx, wy); oval(0, 3, 27, 20, '#6b7a7e'); oval(0, 0, 27, 19, '#eef3ee'); oval(0, 1, 24, 16, '#c3cdca');
    c.beginPath(); c.ellipse(0, 0, 24, 17, 0, 0, TAU); c.clip();
    for (const [dx, dy] of [[-10, 6], [9, 7], [0, -3], [-8, -4], [11, -3]]) { c.save(); c.translate(dx, dy); c.rotate(dx); c.scale(.62, .55); flat[k](); c.restore(); }
    c.restore();
  });
  oval(0, 1, 13, 10, '#eef3ee'); oval(0, 0, 9, 6, '#cf5179'); c.restore();
}
function drawSugarBowl(x, y, spoon) {
  c.save(); c.translate(x, y); oval(5, 6, 48, 11, 'rgba(70,35,25,.3)');
  shape(grad(-44, 0, 44, 0, '#8a2147', [.3, '#e0608a'], '#7a1c3d'), () => { c.moveTo(-44, -46); c.bezierCurveTo(-42, -4, -24, 6, 0, 6); c.bezierCurveTo(24, 6, 42, -4, 44, -46); });
  line('#f8ab25', 3, () => { c.moveTo(-41, -32); c.quadraticCurveTo(0, -16, 41, -32); });
  oval(0, -46, 45, 15, '#f3b3c8'); oval(0, -45, 40, 12, '#7a1c3d'); shape('#fff', () => { c.moveTo(-38, -43); c.quadraticCurveTo(0, -72, 38, -43); c.quadraticCurveTo(0, -30, -38, -43); });
  for (let i = 0; i < 18; i++) box(-26 + hash(i) * 50, -54 + hash(i + 4) * 14, 3, 3, 1, '#d9dedb');
  if (spoon) { line('#7d8a8d', 8, () => { c.moveTo(12, -50); c.lineTo(44, -100); }); line('#eef3ee', 4, () => { c.moveTo(11, -51); c.lineTo(43, -101); }); }
  c.restore();
}

/* ---------- tray, glass, strainer ---------- */
function drawTray(biscuits) {
  oval(GX + 44, 66, 208, 26, 'rgba(70,35,25,.3)'); oval(GX + 40, 54, 206, 32, brass(GX - 166, GX + 246)); oval(GX + 40, 50, 190, 26, '#8d5019'); oval(GX + 40, 51, 184, 24, brass(GX - 144, GX + 224));
  oval(GX + 146, 44, 74, 15, '#b9c4c4'); oval(GX + 146, 41, 70, 13, '#fbf6ea');
  for (let i = 0; i < biscuits; i++) biscuit(GX + 118 + (i % 2) * 14, 28 - i * 12, 0);
}
function biscuit(x, y, a, bitten) {
  c.save(); c.translate(x, y); c.rotate(a); box(-36, -7, 78, 15, 4, '#a8621f'); box(-36, -9, 78, 13, 4, '#e6ab58');
  if (a) { box(-36, -20, 78, 42, 5, '#c98436'); box(-33, -17, 72, 36, 4, '#eab868'); for (let i = 0; i < 10; i++) oval(-24 + (i % 5) * 14, -7 + (i / 5 | 0) * 16, 2, 2, '#a8621f'); if (bitten) for (let i = 0; i < 3; i++) oval(-38, -14 + i * 15, 12, 10, '#0000'); }
  c.restore();
}
function drawGlass(s, lift) {
  const w = y => lerp(46, 62, clamp((50 - y) / 172)), T0 = -122;
  c.save(); c.translate(GX, -lift * 95); c.rotate(-lift * .16);
  if (lift < .1) oval(8, 52, 56, 9, 'rgba(80,35,10,.4)');
  const p = (a, b, k = 0) => { c.moveTo(-w(a) + k, a); c.lineTo(-w(b) + k, b); c.quadraticCurveTo(0, b + 9, w(b) - k, b); c.lineTo(w(a) - k, a); };
  shape('rgba(225,248,242,.36)', () => p(T0, 50)); shape('rgba(235,252,248,.5)', () => p(38, 50));
  if (s.glass > .005) {
    const col = liquidColour(s), y = lerp(36, -100, s.glass), f = s.froth * 24 * clamp(s.glass * 3);
    shape(grad(-60, 0, 60, 0, rgb(mix(col, [90, 34, 12], .3)), [.3, rgb(mix(col, WHITE, .16))], [.7, rgb(col)], rgb(mix(col, [90, 34, 12], .4))), () => p(y, 37, 5));
    if (f > 1) { shape(rgb(mix(col, WHITE, .62)), () => p(y - f * .5, y + f * .5, 5)); for (let i = 0; i < 16; i++) oval(-w(y) + 11 + hash(i) * (w(y) * 2 - 22), y - f * .3 + hash(i + 8) * f * .8, 2 + hash(i + 3) * 3, 2 + hash(i + 3) * 2, rgb(WHITE, .5)); }
    oval(0, y - f * .5, w(y - f * .5) - 5, 9, rgb(mix(col, WHITE, f > 1 ? .72 : .3)));
  }
  for (const x of [-.66, -.3, .08, .46, .78]) line('rgba(255,255,255,.34)', 3, () => { c.moveTo(x * 58, -72); c.lineTo(x * 45, 34); });
  line('rgba(255,255,255,.85)', 5, () => { c.moveTo(-49, -98); c.lineTo(-38, 26); });
  line('rgba(255,255,255,.8)', 3.5, () => c.ellipse(0, T0, 62, 10, 0, 0, TAU));
  c.restore();
}
// The amount in the pan while you pour. Below it a glass (or a leaf, for tea) fills towards a small mark.
// layers: [share of the height, colour] from the bottom up; mark: height to fill to, 0 for none.
function drawAmount(x, y, k, a, { amount, name, layers, mark, leaf, right }) {
  c.save(); c.globalAlpha = a; c.translate(x - (k - 1) * 60, y - (k - 1) * 80); c.scale(k, k);
  const edge = () => { c.beginPath(); c.roundRect(-76, -50, 152, 138, 22); }; edge(); c.fillStyle = 'rgba(76,13,36,.88)'; c.fill();
  if (right) { edge(); c.strokeStyle = 'rgba(248,171,37,.75)'; c.lineWidth = 2.5; c.stroke(); }
  c.textAlign = 'center'; c.fillStyle = '#fff1da'; c.font = (leaf ? 28 : 36) + 'px "Yatra One",Mukta,serif'; c.fillText(amount, 0, -12, 130); c.font = '600 18px Mukta,system-ui,sans-serif'; c.fillText(name, 0, 11);
  const top = 24, h = 52, at = v => top + h * (1 - clamp(v));
  const path = () => { c.beginPath(); if (leaf) { c.moveTo(0, top); c.quadraticCurveTo(32, top + h / 2, 0, top + h); c.quadraticCurveTo(-32, top + h / 2, 0, top); } else { c.moveTo(-19, top); c.lineTo(19, top); c.lineTo(14, top + h); c.lineTo(-14, top + h); c.closePath(); } };
  c.save(); path(); c.clip(); let from = 0; for (const [v, col] of layers) { c.fillStyle = col; c.fillRect(-30, at(from + v), 60, at(from) - at(from + v) + .5); from += v; } c.restore();
  path(); c.strokeStyle = 'rgba(255,241,218,.8)'; c.lineWidth = 2; c.stroke();
  if (mark) { const my = at(mark); line('#f8ab25', 2.5, () => { c.moveTo(-25, my); c.lineTo(25, my); }); for (const s of [-1, 1]) shape('#f8ab25', () => { c.moveTo(s * 25, my); c.lineTo(s * 35, my - 6); c.lineTo(s * 35, my + 6); }); }
  c.restore();
}
// A small name tag. k keeps it the same size on screen however close the view is.
function drawName(text, x, y, k, a, L, R, top) {
  c.save(); c.font = '700 19px Mukta,system-ui,sans-serif'; const w = c.measureText(text).width + 30, half = w / 2 * k + 6;
  c.globalAlpha = a; c.translate(clamp(x, L + half, R - half), Math.max(y, top + 26 * k)); c.scale(k, k);
  box(-w / 2, -18, w, 36, 18, '#fff1da'); c.fillStyle = '#3a0a1d'; c.textAlign = 'center'; c.fillText(text, 0, 6.5); c.restore();
}
function drawStrainer() {
  const x = GX, y = -136;
  line('#7d8a8d', 8, () => { c.moveTo(x - 58, y); c.lineTo(x - 176, y - 26); }); line('#eef3ee', 3, () => { c.moveTo(x - 58, y - 2); c.lineTo(x - 176, y - 28); });
  shape('rgba(205,216,212,.62)', () => { c.moveTo(x - 58, y); c.bezierCurveTo(x - 46, y + 60, x + 46, y + 60, x + 58, y); });
  c.save(); c.beginPath(); c.moveTo(x - 58, y); c.bezierCurveTo(x - 46, y + 60, x + 46, y + 60, x + 58, y); c.clip();
  for (let i = -8; i < 9; i++) { line('rgba(70,85,90,.4)', 1.2, () => { c.moveTo(x + i * 9, y); c.lineTo(x + i * 9 + 26, y + 50); }); line('rgba(70,85,90,.4)', 1.2, () => { c.moveTo(x + i * 9, y); c.lineTo(x + i * 9 - 26, y + 50); }); }
  c.restore(); oval(x, y, 60, 11, steel(x - 60, x + 60)); oval(x, y, 52, 8, '#6e4a30');
  for (let i = 0; i < 16; i++) oval(x - 40 + hash(i) * 80, y + 2 - hash(i + 5) * 7, 4, 2.4, '#3d1c10');
}
// Fragrance, seen: one curling ribbon for each spice in the cup.
const SCENT = { crush: [255, 214, 120], cinnamon: [240, 150, 90], clove: [214, 130, 150], tulsi: [160, 220, 130], fennel: [220, 230, 130], pepper: [235, 225, 215] };
function drawScent(list, x, y, h, k) {
  list.forEach((s, i) => {
    const off = (i - (list.length - 1) / 2) * 24, t = calm ? 0 : T;
    c.lineCap = 'butt';
    for (let j = 0; j < 22; j++) {
      const p = j / 22, q = (j + 1) / 22, at = v => x + off * (1 + v * 1.8) + Math.sin(v * 7 - t * .9 + i * 1.8) * 26 * v;
      c.beginPath(); c.moveTo(at(p), y - p * h); c.lineTo(at(q), y - q * h - .6);
      c.strokeStyle = rgb(SCENT[s], k * .6 * Math.sin(Math.PI * (p * .92 + .08))); c.lineWidth = 7 * (1 - p) + 2; c.stroke();
    }
  });
}
const puff = document.createElement('canvas'); puff.width = puff.height = 64;
{ const p = puff.getContext('2d'), g = p.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,252,244,.5)'); g.addColorStop(1, 'rgba(255,252,244,0)'); p.fillStyle = g; p.fillRect(0, 0, 64, 64); }
