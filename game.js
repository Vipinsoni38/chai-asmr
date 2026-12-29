const $ = id => document.getElementById(id);
const mq = matchMedia('(prefers-reduced-motion:reduce)');
let calm = mq.matches, T = 0;
mq.addEventListener?.('change', () => calm = mq.matches);

/* S is the cup being made, as plain JSON so a reload can restore it.
   mode: home -> kitchen (everything, in any order) -> serve (straining) -> sip */
const fresh = () => ({ mode: 'kitchen', water: 0, milk: 0, tea: 0, leaves: 0, infuse: 0, marble: 0, sugar: 0, spices: [], floats: [], pounds: 0, bits: 1,
  lit: false, temp: 0, foam: 0, peaked: false, rises: 0, brew: 0, turns: 0, poured: 0, glass: 0, froth: 0, biscuits: 4 });
let S = { ...fresh(), mode: 'home' };
const fx = { next: null, nextA: 0, spin: 0, swirl: 0, rings: [], bubbles: [], falls: [], steam: [], splash: [], taps: [], hit: 0, live: 0, lift: 0, flame: 0, knob: 0, igniting: 0, stirA: 0, clinkA: 0, high: .35, sip: 0, dunk: 0, serve: 0, hush: 0, focus: 0, up: 0, spoon: 0, badge: 0, badgeOf: 'water', name: null };
const pan = { lx: -RX, ly: STOVE_Y + RIM, a: 0 };
const cam = { x: 0, y: 0, s: 0, pad: 0 };
let W = 1, H = 1, D = 1, wide = false, held = null, heldFor = 0, after = 0, goal = 0, boils = 0, idle = 3, served = 0, busy = 0, queue = [];

const SPICES = { crush: 'Ginger elaichi', cinnamon: 'Cinnamon', clove: 'Cloves', tulsi: 'Tulsi', fennel: 'Fennel', pepper: 'Black pepper' };

/* ---------- where things stand ---------- */
// ox, h: middle and height of the drawing, measured from the pouring lip.
const items = { water: { ox: 52, h: 150, hw: 100 }, milk: { ox: 46, h: 210, hw: 50 }, tea: { ox: 48, h: 142, hw: 50 }, mortar: { ox: 0, h: 0, hw: 112 }, sugar: { ox: 0, h: 0, hw: 48 } };
const place = { dabba: [0, 0], tray: [0, 0, 1] };
function layout() {
  const put = (k, x, y, s) => { const it = items[k]; it.hx = x; it.hy = y; it.hk = s; if (!it.p) it.p = { x: 0, y: 0, a: 0, k: s, up: 0, tilt: 0 }; if (held !== k) Object.assign(it.p, rest(it)); };
  if (wide) {
    put('water', -590, 62, .95); put('milk', -440, 62, .85); put('mortar', -300, 12, .85); put('tea', -130, 205, .8); put('sugar', 130, 198, 1.1);
    place.dabba = [-340, 160]; place.tray = [GX, 0, 1];
  } else {
    put('water', -148, 236, .78); put('mortar', 2, 196, .66); put('tea', 118, 236, .72); put('milk', 197, 236, .7); put('sugar', 180, 386, 1);
    place.dabba = [32, 338]; place.tray = [-163, 378, .42];
  }
}
const rest = it => ({ x: it.hx - it.ox * it.hk, y: it.hy - it.h * it.hk });
function view() {
  if (S.mode === 'home' && !wide) { const s = W / 600; return { x: 0, w: 600, h: 1, y: -795 + (H - $('home').offsetHeight) / s }; } // the whole rainy window, just under the title
  if (S.mode === 'sip') return { x: GX + 40, w: 400, h: 480, y: 100, pad: $('card').offsetHeight };
  if (S.mode === 'serve') return { x: GX + 40, w: 420, h: 720, y: 130 };
  if (fx.focus > 0) { const m = items.mortar; return { x: m.hx, w: 300, h: 420, y: m.hy + 130 }; }
  return wide ? { x: 0, w: 1360, h: 730, y: 225 } : { x: 0, w: 472, h: 890, y: 420 };
}

/* ---------- one touch ---------- */
const inTray = (x, y) => { const [tx, ty, k] = place.tray; return x > tx - 175 * k && x < tx + 255 * k && y > ty - 150 * k && y < ty + 95 * k; };
function hit(x, y) {
  if (S.mode === 'serve') return 'pour';
  if (S.mode === 'sip') return Math.abs(x - GX) < 85 && y > -190 && y < 70 ? 'glass' : x > GX + 62 && x < GX + 240 && y > -50 && y < 80 ? 'biscuit' : null;
  for (const k of ['sugar', 'tea', 'milk', 'water', 'mortar']) {
    const it = items[k], s = it.hk, top = k === 'mortar' ? it.hy - 175 * s : k === 'sugar' ? it.hy - 100 : it.hy - it.h * s, bottom = k === 'mortar' ? it.hy + 66 * s : it.hy + 10;
    if (Math.abs(x - it.hx) < it.hw * s + 5 && y > top - 6 && y < bottom) return k;
  }
  const dx = x - place.dabba[0], dy = y - place.dabba[1];
  if ((dx / 94) ** 2 + (dy / 72) ** 2 < 1) return WELLS.map((k, i) => [k, Math.hypot(wellAt(i)[0] - dx, (wellAt(i)[1] - dy) * 1.4)]).sort((a, b) => a[1] - b[1])[0][0];
  if (inTray(x, y)) return 'tray';
  if (Math.hypot(x, y - 32) < 44) return 'knob';
  if (Math.abs(x) < 142 && y > -255 && y < -148) return 'pan';
  if ((Math.abs(x) < 150 && y >= -148 && y < -40) || (x > 110 && x < 310 && y > -240 && y < -120)) return 'pan';
  return null;
}
const surfaceAt = (x, y) => y > -50 ? 'counter' : y > -322 ? 'tile' : Math.abs(x + 221) < 50 && y > -470 ? 'leaf' : Math.abs(x) < 250 ? 'window' : y > -530 && y < -410 && Math.abs(x) > 340 ? 'milk' : 'counter';

// One touch starts a thing and it finishes by itself (see work). Touching it again stops it early,
// and touching something else meanwhile lines it up to go next.
function grab(k, x, y) {
  Sound.start(); idle = 0;
  if (S.mode === 'home') { S.mode = 'kitchen'; idle = 3; return; }
  const side = clamp((x - cam.x) * cam.s / W * 2, -1, 1);
  if (S.mode === 'serve') return;
  if (!k) { Sound.touch(surfaceAt(x, y), side); fx.taps.push({ x, y, t: 0 }); return; }
  if (k === 'glass') return S.glass > .06 ? sip() : begin();
  if (k === 'biscuit') return dunk();
  if (k === 'knob') return turnKnob();
  if (WELLS.includes(k)) return toss(k, side);
  if (k === 'pan' && held === 'pan' && S.rises + S.peaked >= 3) { if (!queue.includes(k)) queue.push(k); return; } // the last boil is settling: pour once it has
  if (held && (k === held || (k === 'pan' && held === 'stir'))) { if (k === 'sugar') queue.push(k); else if (heldFor > .8) { if (k === 'pan') boils = 0; letGo(); } return; } // a quick double tap changes nothing
  Sound.touch(k, side); fx.taps.push({ x, y, t: 0 });
  if (held) { if (!queue.includes(k)) queue.push(k); return; }
  use(k);
}
function toss(k, side) { // a pinch, in an arc from its bowl to the pan
  const [wx, wy] = wellAt(WELLS.indexOf(k)), x = place.dabba[0] + wx, y = place.dabba[1] + wy, t = 1.5;
  nameIt(SPICES[k], x, y - 88); Sound.pinch(side); Sound.touch('dabba', side, .5);
  fx.falls.push({ kind: k, x, y, vx: (rnd(-50, 50) - x) / t, v: (panSurface() - y) / t - 475 * t, r: rnd(-2, 2) });
}
function use(k) {
  if (k === 'tray') { if (fillOf(S) > .03) toServe(); return; }
  if (k === 'mortar' && !S.bits) return pound();
  if (k === 'pan') {
    if (S.rises >= 3) return toServe(); // boiled three times: the pan pours into the glass
    if (S.milk > .05 && S.tea > .05) { boils = 3; if (!S.lit && !fx.igniting) turnKnob(); }
    if (S.foam > .08 || fillOf(S) < .03) return; // already climbing: it lifts itself at the top
    k = 'stir'; fx.stirA = 0; Sound.clink(.8);
  }
  if (k in GOOD) { // enough for the cup, and a little more on each touch after that
    const good = GOOD[k](S.water > .08 ? S : { ...S, water: .5 }); fx.badge = 2.6; fx.badgeOf = k;
    if (k === 'tea' ? S.tea >= 1 : brimming(k)) return;
    goal = S[k] < good * .95 ? good : S[k] + .1;
  }
  if (k === 'sugar' && S.sugar >= 6) return;
  if (k !== 'mortar') fx.focus = 0;
  held = k; heldFor = after = 0;
}
function letGo() {
  const k = held; held = null; if (!k) return;
  if (items[k]) { items[k].landing = true; items[k].done = items[k].carry = false; } else if (k === 'stir' && S.turns > .5) Sound.taps();
  if (k === 'tea' && S.tea > .05 && S.water > .08 && S.rises < 3 && !S.lit && !fx.igniting) turnKnob(); // tea is in: the gas comes on by itself
}
function work(dt) { // carry on with whatever was touched, and stop when it is done
  const m = items.mortar; let done = false;
  if (S.mode === 'serve') { served += dt; if (!held && served > 1.2) { held = 'pour'; heldFor = 0; } return; }
  if (S.mode !== 'kitchen') return;
  if (!held && queue.length) use(queue.shift());
  if (!held && boils > S.rises && S.foam > .88) { held = 'pan'; heldFor = 0; }
  if (held === 'water' || held === 'milk') done = S[held] >= goal - .001 || brimming(held);
  else if (held === 'tea') done = S.tea >= goal - .001 || S.tea >= 1;
  else if (held === 'sugar') done = items.sugar.done && (after += dt) > .7;
  else if (held === 'stir') done = heldFor > 5.5;
  else if (held === 'pan') { done = S.foam <= 0 && (after += dt) > .7; if (done && S.rises >= boils) { boils = 0; S.lit = false; Sound.tick(); } if (done) after = 0; }
  else if (held === 'mortar') {
    after += dt;
    if (!m.carry && S.pounds < 7) { if (after > .55) { after = 0; pound(rnd(-1, 1)); } } else if (!m.carry) { if (after > .9) m.carry = true; }
    else if (S.bits > 0) after = 0; else done = after > .5;
  }
  if (done) letGo();
}
const GINGER = 'Ginger and elaichi';
const nameIt = (text, x, y) => { fx.name = { text, x, y, t: 1.8 }; };
function naming(dt) { // names follow what you hold, then linger a moment
  const m = items.mortar, g = items.sugar.p;
  if (held === 'mortar' && m.away && S.bits > 0) nameIt(GINGER, m.p.x - 200 * m.p.up, m.p.y - 120 + 40 * m.p.up);
  else if (held === 'sugar') nameIt('Sugar' + (S.sugar > 1 ? ', ' + S.sugar + ' spoons' : ''), g.x + 24, g.y - 52);
  if (fx.name && (fx.name.t -= dt) <= 0) fx.name = null;
}
function pound(side = 0) { if (S.bits > .1) nameIt(GINGER, items.mortar.hx - 100, items.mortar.hy - (wide ? 170 : 110)); S.pounds++; fx.hit = 1; fx.focus = 2.6; S.bits > .1 ? Sound.pound(clamp(S.pounds / 10), side) : Sound.stone(side); try { navigator.vibrate?.(8); } catch {} }
function turnKnob() { if (S.lit) { S.lit = false; boils = 0; Sound.tick(); } else if (!fx.igniting) fx.igniting = .001; }
function toServe() { S.lit = false; held = null; queue = []; boils = served = 0; S.glass = 0; S.mode = 'serve'; fx.high = .35; }
function toSip() { held = null; S.mode = 'sip'; idle = 0; Sound.glass(); }
function begin() { S = fresh(); held = null; queue = []; boils = 0; for (const k in items) { items[k].done = items[k].carry = false; items[k].landing = true; } Object.assign(fx, { bubbles: [], rings: [], falls: [], igniting: 0, sip: 0, dunk: 0, focus: 0, lift: 0, badge: 0, name: null }); idle = 2; }
function sip() { if (busy > T) return; busy = T + 1.7; fx.sip = 1.7; Sound.sip(); }
function dunk() { if (busy > T || S.biscuits < 1 || S.glass < .06) return; busy = T + 2.9; fx.dunk = 2.9; S.biscuits--; Sound.touch('counter'); }

/* ---------- words: few, late and quiet ---------- */
// What comes naturally next, in the order of the checklist. The gas comes on by itself after the tea.
function suggest() {
  if (S.water < .3) return ['Touch the jug', 'water'];
  if (!S.spices.includes('crush')) return ['Touch the mortar to crush the ginger', 'mortar'];
  if (S.spices.length < 2) return ['Touch a masala or two', 'dabba'];
  if (S.tea <= .05) return ['Touch the tea tin', 'tea'];
  if (S.milk <= .05) return ['Touch the milk', 'milk'];
  if (!S.sugar) return ['Touch the sugar for a spoon', 'sugar'];
  return [S.rises < 3 ? 'Touch the pan to stir and boil' : 'Touch the pan to pour your chai', 'pan'];
}
// Its edge turns a faint green while nothing else is going on.
function markNext(dt) {
  const free = S.mode === 'kitchen' && !held && !queue.length && !boils && S.foam < .08, k = free ? suggest()[1] : null;
  if (k && k === fx.next) fx.nextA = Math.min(1, fx.nextA + dt * 1.2); else if ((fx.nextA -= dt * 3) <= 0) { fx.nextA = 0; fx.next = k; }
}
function drawNext() {
  const k = fx.next, it = items[k]; if (!k || fx.nextA <= 0 || S.mode !== 'kitchen') return;
  c.save(); c.globalAlpha = fx.nextA * (calm ? .75 : .72 + .18 * Math.sin(T * 1.5));
  if (k === 'pan') { c.globalAlpha *= .65; c.translate(pan.lx, pan.ly); c.rotate(pan.a); c.translate(RX, -RIM); outline(k, -150, -200, 465, 215, () => drawPan(fresh(), fx)); }
  else if (k === 'dabba') { c.translate(...place.dabba); outline(k, -90, -62, 190, 145, () => drawDabba(0, 0)); }
  else if (k === 'sugar') { c.translate(it.hx, it.hy); outline(k, -52, -108, 110, 128, () => drawSugarBowl(0, 0, true)); }
  else { c.translate(it.p.x, it.p.y); c.scale(it.p.k, it.p.k); if (k === 'mortar') outline(k, -118, -265, 255, 345, () => drawMortar(0, 0, false, 1, false)); else outline(k, -40, -30, 190, it.h + 50, () => props[k](0, 0, 0)); }
  c.restore();
}
function words() {
  if (S.mode === 'home') return '';
  if (S.mode === 'sip') return idle > 4 && fx.dunk <= 0 && fx.sip <= 0 ? S.glass > .06 ? 'Touch the glass to sip' : 'Touch the glass for another cup' : '';
  if (S.mode === 'serve') return '';
  if (held === 'pan') return S.foam > .06 ? 'Breathe out' : S.rises ? ['', 'One boil', 'Two boils', 'Three boils, just right'][S.rises] || S.rises + ' boils' : '';
  if (held) return '';
  if (S.foam > .08) return 'Breathe in';
  return idle > 5 ? suggest()[0] : '';
}
// A quiet checklist, only read when you open it. Any order is fine.
const TODO = [
  ['Water', s => s.water > .1], ['Ginger and elaichi', s => s.spices.includes('crush')],
  [s => { const n = s.spices.filter(k => k !== 'crush').length; return n ? `Masala, ${n} added` : 'Masala, a pinch or two'; }, s => s.spices.some(k => k !== 'crush')],
  ['Tea', s => s.tea > .05], ['Milk', s => s.milk > .05], ['Sugar', s => s.sugar > 0], [s => `Boils, ${s.rises} of 3`, s => s.rises >= 3]
];
let listed = '';
function showList(open) { $('todo').hidden = !open; $('list').setAttribute('aria-expanded', String(open)); }
function writeList() {
  const rows = S.mode === 'kitchen' ? TODO.map(([name, done]) => [typeof name === 'string' ? name : name(S), done(S)]) : [], key = JSON.stringify(rows);
  if (key === listed) return; listed = key; $('list').hidden = !rows.length; if (!rows.length) return showList(false);
  const n = rows.filter(r => r[1]).length, ul = $('todo').firstElementChild; $('list').textContent = `${n}/${rows.length}`; $('list').setAttribute('aria-label', `Checklist, ${n} of ${rows.length} done`);
  if (!ul.children.length) ul.append(...rows.map(() => document.createElement('li')));
  rows.forEach(([name, done], i) => { const li = ul.children[i]; li.textContent = name; li.classList.toggle('done', done); li.setAttribute('aria-label', name + (done ? ', done' : ', not yet')); });
}
let said = '', carded = '';
function write() {
  Sound.rested(S.mode === 'sip');
  const w = words(), el = $('whisper'); if (w !== said) { said = w; if (w) el.textContent = w; el.classList.toggle('on', !!w); }
  $('home').classList.toggle('off', S.mode !== 'home'); $('again').hidden = S.mode === 'home'; $('maker').hidden = S.mode !== 'home';
  document.body.classList.toggle('hush', !!held); writeList();
  const key = S.mode + (S.glass > .06); if (key === carded) return; carded = key;
  $('card').hidden = S.mode !== 'sip';
  if (S.mode === 'sip') { const t = taste(S); $('title').textContent = `Your chai, ${t.total}/100`; $('line').textContent = S.glass > .06 ? t.line : 'All gone. Stay with the rain a while.'; showTaste(); dressShare(); }
  keys();
}

/* ---------- simulation ---------- */
const chance = (rate, dt) => Math.random() < rate * dt;
const ease = (k, dt) => 1 - Math.exp(-k * dt);
const panSurface = () => pan.ly + surfaceOff(S);
const ring = (x, s = 60) => { if (fx.rings.length < 24) fx.rings.push({ x, s, t: 0 }); };
const splash = (x, n, k = 1) => { for (let i = 0; i < n; i++) fx.splash.push({ x, y: panSurface(), vx: rnd(-80, 80) * k, vy: rnd(-190, -60) * k }); };

const brimming = k => S[k] >= CAP[k] || ml(S) >= MAX - .5;
// Crossing the right amount rings one quiet note.
function cue(k, was) { const g = GOOD[k](S); if (S.water > .08 && was < g && S[k] >= g) { Sound.enough(); try { navigator.vibrate?.(6); } catch {} } }
const spoons = n => { const h = Math.round(n * 2) / 2, w = Math.floor(h); return (w || h === 0 ? w : '') + (h % 1 ? '½' : '') + (h > 1 ? ' spoons' : ' spoon'); };
function drawTag() {
  const k = fx.badgeOf, leaf = k === 'tea', g = k === 'water' || S.water > .08 ? GOOD[k](S) : 0, full = MAX / ML, n = S.tea / SPOON;
  const upTo = leaf ? g / SPOON / 2 : (g + S[k === 'water' ? 'milk' : 'water']) / full; // the leaf is full at two spoons, the glass when the pan is
  drawAmount(-142, -334, Math.max(1, .72 / cam.s), clamp(fx.badge * 1.5), { amount: leaf ? spoons(n) : Math.round(S[k] * ML / 5) * 5 + ' ml', name: k, leaf, mark: g ? upTo : 0,
    layers: leaf ? [[n / 2, '#a5522a']] : [[S.water / full, '#9fd0cb'], [S.milk / full, '#fffaf0']], right: g > 0 && Math.abs(S[k] - g) < g * .14 });
}
function moveItem(k, dt) { // carry it, tilt it over the pan, set it back down
  const it = items[k], p = it.p, on = held === k, home = rest(it);
  let to = home, over = false, scale = it.hk;
  if (on && (k !== 'mortar' || it.carry)) {
    scale = k === 'mortar' ? .85 : 1; fx.focus = k === 'mortar' ? 0 : fx.focus;
    if (heldFor > .2) { to = { x: k === 'mortar' ? 100 : k === 'sugar' ? 12 : k === 'milk' ? 22 : 44, y: k === 'mortar' ? -305 : -352 }; over = Math.hypot(p.x - to.x, p.y - to.y) < 60; }
    it.away = true;
  }
  const e = ease(on ? 7 : 5, dt); p.x = lerp(p.x, to.x, e); p.y = lerp(p.y, to.y, e); p.k = lerp(p.k, scale, e);
  p.up = lerp(p.up, on && it.away ? 1 : 0, ease(6, dt));
  const empty = k === 'tea' ? S.tea >= 1 : (k === 'water' || k === 'milk') && brimming(k);
  p.tilt = lerp(p.tilt, over && !empty && !(k === 'sugar' && it.done) ? 1 : 0, ease(over ? 4.5 : 6, dt));
  if (it.landing && Math.hypot(p.x - home.x, p.y - home.y) < 7) { it.landing = false; if (it.away) Sound.touch(k, clamp(it.hx / 300, -1, 1), .7); it.away = false; }
  return over && p.tilt > .6;
}
const landX = k => clamp(items[k].p.x - 34, -95, 95);

function update(dt) {
  heldFor += dt; work(dt); markNext(dt); idle = held || boils ? 0 : idle + dt; fx.focus = Math.max(0, fx.focus - dt);
  const kitchen = S.mode === 'kitchen', on = {}; for (const k in items) on[k] = moveItem(k, dt);
  const adding = held && held !== 'pan' && held !== 'stir' && held !== 'pour';

  // Water and milk
  let pourP = 0, pouring = false;
  for (const k of ['water', 'milk']) if (on[k] && !brimming(k)) {
    pouring = true; fx.badge = 2.6; fx.badgeOf = k; const was = S[k]; S[k] = Math.min(CAP[k], S[k] + dt * .12, MAX / ML - S[k === 'water' ? 'milk' : 'water']); pourP = fillOf(S); S.temp = Math.max(0, S.temp - dt * .12);
    cue(k, was);
    if (k === 'milk') S.marble = Math.min(1, S.marble + dt * .5);
    const x = landX(k); if (chance(9, dt)) { ring(x, 70); Sound.bubble(rnd(280, 620) + pourP * 520, rnd(.6, 1.2)); } if (chance(18, dt)) splash(x, 1, .6);
    Sound.lean('pour', x / 130);
  }
  fx.badge = Math.max(0, fx.badge - dt);
  // Tea leaves
  if (on.tea && S.tea < 1) { const was = S.tea; S.tea = Math.min(1, S.tea + dt * .08); cue('tea', was); fx.badge = 2.6; fx.badgeOf = 'tea'; S.leaves = S.tea * 90 | 0; const x = items.tea.p.x - 30; if (chance(60, dt)) fall('leaf', x + rnd(-24, 24), items.tea.p.y + 26); }
  S.infuse += (S.tea - S.infuse) * ease(.08 + S.temp * .3, dt);
  // Sugar: one spoon each time you pick it up
  if (on.sugar && !items.sugar.done && S.sugar < 6) { items.sugar.done = true; S.sugar++; Sound.sugar(); const p = items.sugar.p; for (let i = 0; i < 24; i++) fall('grain', p.x + rnd(-10, 26), p.y + 8 - i * 7); }
  // What you crushed goes into the pan
  if (on.mortar && S.bits > 0) {
    S.bits = Math.max(0, S.bits - dt / 1.5); const p = items.mortar.p;
    if (chance(46, dt)) fall('bit', p.x - 112 + rnd(-16, 22), p.y + rnd(0, 30));
    if (!S.bits) { S.spices.push('crush'); S.floats.push('crush', 'crush', 'crush'); }
  }

  // Straining
  let straining = false; fx.serve = lerp(fx.serve, S.mode === 'serve' || S.mode === 'sip' ? 1 : 0, ease(4, dt));
  if (S.mode === 'serve') {
    const full1 = share(S); if (held) fx.high = lerp(fx.high, .3 + .7 * Math.sin(clamp(S.glass / full1) * Math.PI), ease(2, dt)); // a long stretch in the middle makes the froth
    straining = held === 'pour' && pan.a < -.72 && S.glass < full1;
    if (straining) { S.glass = Math.min(full1, S.glass + dt * .13); S.froth = clamp(S.froth + dt * .2 * (fx.high - .12)); Sound.lean('pour', 0); if (chance(10, dt)) Sound.bubble(rnd(420, 700) + S.glass * 950, rnd(.5, 1.1)); }
    S.poured = S.glass / full1;
    if (S.glass >= full1) toSip();
  }
  Sound.set('pour', pouring || straining ? .45 + (straining ? fx.high * .4 : 0) : 0, straining ? 900 + S.glass * 1500 + fx.high * 500 : 600 + pourP * 1200);

  Sound.set('shake', on.tea && S.tea < 1 ? .8 : 0); Sound.set('tip', on.mortar && S.bits > 0 ? .7 : 0); Sound.set('fizz', S.foam > .05 && S.lit ? S.foam * .5 : 0);

  // Flame
  if (fx.igniting) { const was = fx.igniting; fx.igniting += dt; for (const t of [.05, .3, .55]) if (was < t && fx.igniting >= t) Sound.tick(); if (fx.igniting > .85) { S.lit = true; fx.igniting = 0; Sound.whoosh(); } }
  if (!kitchen && S.mode !== 'home') S.lit = false;
  fx.flame = lerp(fx.flame, S.lit ? 1 : 0, ease(3, dt)); fx.knob = lerp(fx.knob, S.lit || fx.igniting ? -1.57 : 0, ease(6, dt)); Sound.set('flame', fx.flame * .2);

  // Lift the pan and the boil settles. A boil is one full climb and fall.
  const lifting = held === 'pan', full = fillOf(S);
  fx.lift = lerp(fx.lift, lifting ? 1 : 0, ease(4, dt));
  if (lifting) fx.up = 1;
  else if (fx.up && fx.lift < .12) { fx.up = 0; if (kitchen) Sound.rest(); }
  S.temp = clamp(S.temp + (S.lit && full > .02 && !lifting ? dt / 9 : -dt / 30));
  const climbs = kitchen && S.lit && boils > S.rises && !lifting && !adding && held !== 'stir' && S.temp > .92 && S.milk > .05 && S.tea > .05;
  if (climbs) { S.foam = Math.min(.95, S.foam + dt / 5.4); } else S.foam = Math.max(0, S.foam - dt / (adding || held === 'stir' ? 14 : 5.2));
  if (S.foam > .6) S.peaked = true; if (S.peaked && S.foam <= .06) { S.peaked = false; S.rises++; }
  S.brew = lerp(S.brew, S.rises, ease(.8, dt));
  const heat = S.lit && full > .02 ? clamp(S.temp * .55 + S.foam * .45) * (1 - clamp(fx.lift) * .6) : 0;
  Sound.set('simmer', heat * .5, 200 + heat * 160);
  if (chance(heat * 34, dt)) { if (fx.bubbles.length < 40) { const a = rnd(0, TAU), r = rnd(0, 108); const big = rnd(3, 5 + heat * 7); fx.bubbles.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, r: big, t: 0, l: rnd(.3, .8) }); if (Math.random() < .4) Sound.bubble(1900 / (big + 1.5), rnd(.3, .9) * (.4 + heat)); } }
  fx.bubbles = fx.bubbles.filter(b => (b.t += dt) < b.l); fx.rings = fx.rings.filter(r => (r.t += dt * 1.1) < 1); fx.taps = fx.taps.filter(r => (r.t += dt * 1.6) < 1);

  // Stirring
  let speed = 0;
  if (held === 'stir') {
    speed = 2.3 * clamp(heldFor * 1.5); fx.stirA += speed * dt;
    if (full > .02) { S.turns += Math.abs(speed) * dt / TAU; S.marble = Math.max(0, S.marble - Math.abs(speed) * dt / 20); }
    fx.clinkA += Math.abs(speed) * dt; if (fx.clinkA > 4.6) { fx.clinkA = rnd(0, 1.6); Sound.clink(rnd(.4, 1)); }
  } else S.marble = Math.max(0, S.marble - dt * (S.rises ? .1 : .004));
  Sound.set('stir', Math.min(Math.abs(speed) * .09, .4) * (full > .02 ? 1 : .4), 1500 + Math.abs(speed) * 260); Sound.lean('stir', Math.cos(fx.stirA) * .85);
  fx.swirl = lerp(fx.swirl, full > .02 ? Math.abs(speed) : 0, ease(speed ? 3 : .7, dt)); fx.spoon = lerp(fx.spoon, held === 'stir' ? 1 : 0, ease(8, dt));
  fx.spin += (speed ? speed * .7 : fx.swirl * .5 + .04) * dt * (calm && !speed ? 0 : 1);

  // Things in the air
  fx.falls = fx.falls.filter(f => {
    f.v += 950 * dt; f.y += f.v * dt; f.x += (f.vx || 0) * dt; if (f.v < 0 || f.y < panSurface()) return true;
    if (f.kind === 'leaf') { if (chance(12, dt)) ring(f.x, 22); }
    else if (f.kind === 'grain') { if (Math.random() < .5) Sound.grit(rnd(.4, 1)); if (Math.random() < .3) ring(f.x, 24); }
    else if (f.kind === 'bit') { if (full > .02) { if (Math.random() < .4) Sound.bubble(rnd(350, 800), rnd(.6, 1.2)); ring(f.x, 34); splash(f.x, 1, .7); } else if (Math.random() < .3) Sound.grit(1); }
    else { if (!S.spices.includes(f.kind)) S.spices.push(f.kind); if (S.floats.length < 16) S.floats.push(f.kind); if (full > .02) { Sound.plop(f.kind === 'cinnamon' ? 1.3 : f.kind === 'tulsi' ? .7 : 1); ring(f.x, 110); ring(f.x, 60); splash(f.x, 8); } else Sound.touch('pan', 0, .6); }
    return false;
  });
  fx.splash = fx.splash.filter(q => { q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; return q.vy < 200; });

  // Drinking
  fx.hit = Math.max(0, fx.hit - dt * 5); fx.live = lerp(fx.live, fx.focus > 0 && !items.mortar.away ? 1 : 0, ease(6, dt));
  if (fx.sip > 0) { fx.sip -= dt; if (fx.sip < 1.3) S.glass = Math.max(0, S.glass - dt * .15); if (S.glass < .06) S.glass = 0; }
  if (fx.dunk > 0) { const was = fx.dunk; fx.dunk -= dt; if (was > 2.1 && fx.dunk <= 2.1) Sound.plop(.8); if (was > .7 && fx.dunk <= .7) Sound.crunch(); }

  // Steam
  const inServe = S.mode === 'serve' || S.mode === 'sip', from = inServe ? S.glass > .06 && [GX, -130 - (fx.sip > 0 ? 80 : 0), 30, 9] : heat > .2 && [0, pan.ly - 10, 90, 4 + heat * 14];
  if (from && !calm && chance(from[3], dt)) fx.steam.push({ x: from[0] + rnd(-from[2], from[2]), y: from[1], t: 0, s: rnd(.7, 1.3), w: rnd(0, 6) });
  fx.steam = fx.steam.filter(q => { q.t += dt / 4; q.y -= 52 * dt * q.s; q.x += Math.sin(T * .8 + q.w) * 14 * dt; return q.t < 1; });

  const e = ease(3.6, dt), sv = S.mode === 'serve';
  pan.lx = lerp(pan.lx, sv ? GX + 34 : -RX, e); pan.ly = lerp(pan.ly, sv ? -212 - fx.high * 210 : STOVE_Y + RIM - fx.lift * 74, ease(sv ? 3.6 : 7, dt));
  pan.a = lerp(pan.a, sv ? (held === 'pour' ? -.86 - S.poured * .35 : -.16) : 0, e);
  fx.hush = lerp(fx.hush, held ? 1 : 0, ease(held ? .7 : 1.6, dt));
  naming(dt); write();
}
function fall(kind, x, y) { fx.falls.push({ kind, x, y, v: 40, r: rnd(-2, 2) }); }

/* ---------- frame ---------- */
function drawItem(k) {
  const it = items[k], p = it.p, pour = k === 'water' || k === 'milk';
  if (p.up > .02) { c.globalAlpha = (1 - p.up) * .8 + .2; } if (k !== 'mortar') oval(it.hx + 5, it.hy + 1, it.hw * it.hk * .8, 9, 'rgba(70,35,25,.28)'); c.globalAlpha = 1;
  if (pour && held === k && p.tilt > .6 && !brimming(k)) stream(p.x + 2, p.y + 6, landX(k), panSurface() + 4, k === 'milk' ? 9 : 8, k === 'milk' ? WHITE : [196, 230, 226]);
  const shake = k === 'tea' && p.tilt > .5 && !calm ? Math.sin(T * 26) * 6 : 0;
  c.save(); c.translate(p.x + shake, p.y); c.scale(p.k, p.k);
  if (k === 'mortar') { c.translate(-112, -66); c.rotate(-p.tilt * 1.15); c.translate(112, 66); drawMortar(S.pounds, fx.hit, fx.live > .3, S.bits, p.up > .08); }
  else { c.rotate(k === 'sugar' ? -p.tilt * .9 : -p.tilt * (k === 'tea' ? 1.95 : 1.33)); props[k](k === 'sugar' && it.done ? 1 : p.tilt, S.milk, S.water > .08 ? goodMilk(S) : 0); }
  c.restore();
}
function render(dt) {
  const v = view(), pad = v.pad || 0, e = calm || !cam.s ? 1 : ease(2.6, dt), ts = Math.min(W / v.w, (H - pad) / v.h) * (calm ? 1 : 1 + fx.hush * .05);
  cam.s = lerp(cam.s || ts, ts, e); cam.x = lerp(cam.x, v.x, e); cam.y = lerp(cam.y, v.y, e); cam.pad = lerp(cam.pad, pad, e);
  const s = cam.s, k = D * s; c.setTransform(k, 0, 0, k, D * (W / 2 - cam.x * s), D * (H - cam.pad - cam.y * s));
  drawRoom(cam.x - W / 2 / s, cam.x + W / 2 / s, cam.y - (H - cam.pad) / s); drawStove(fx.flame, fx.knob);

  drawNext();

  const serve = S.mode === 'serve', sip = S.mode === 'sip', pouring = serve && held === 'pour' && pan.a < -.72 && S.glass < share(S), far = wide ? 1 : fx.serve;
  if (!wide && fx.serve < .98) { const [x, y, m] = place.tray; c.save(); c.globalAlpha = 1 - fx.serve; c.translate(x, y); c.scale(m, m); c.translate(-GX, 0); drawTray(S.biscuits); drawGlass(S, 0); c.restore(); }
  if (far > .02) {
    c.globalAlpha = far; drawTray(S.biscuits); c.globalAlpha = 1;
    if (pouring) stream(GX, -100, GX, lerp(36, -100, S.glass), 4, liquidColour(S));
    if (fx.dunk > 0 && fx.dunk <= 2.3) drawBiscuit(); if (far > .5) drawGlass(S, sipLift()); if (fx.dunk > 2.3) drawBiscuit();
    if (serve) drawStrainer();
  }
  if (pouring) stream(pan.lx + 2, pan.ly + 4, GX + 4, -138, 9, liquidColour(S));
  c.save(); c.translate(pan.lx, pan.ly); c.rotate(pan.a); c.translate(RX, -RIM); drawPan(S, fx);
  if (fx.spoon > .03) { c.globalAlpha = fx.spoon; c.translate(0, (1 - fx.spoon) * -60); drawSpoon(fx.stirA, RIM + surfaceOff(S)); } c.restore();

  drawDabba(...place.dabba); drawSugarBowl(items.sugar.hx, items.sugar.hy, items.sugar.p.up < .1);
  const order = Object.keys(items).filter(k => k !== 'sugar' || items.sugar.p.up > .1).sort((a, b) => items[a].p.up - items[b].p.up);
  for (const k of order.filter(k => items[k].p.up <= .05)) drawItem(k);
  for (const f of fx.falls) {
    if (f.kind === 'leaf') oval(f.x, f.y, 4, 2.6, '#3d1c10'); else if (f.kind === 'grain') box(f.x, f.y, 4, 4, 1, '#fff'); else if (f.kind === 'bit') oval(f.x, f.y, 5.5, 4, f.r > .7 ? '#7fa848' : '#e2b45c');
    else { c.save(); c.translate(f.x, f.y); c.rotate(f.r + T * 3); flat[f.kind](); c.restore(); }
  }
  for (const k of order.filter(k => items[k].p.up > .05)) drawItem(k);

  if (fx.badge > 0 && S.mode === 'kitchen') drawTag();
  if (fx.name && S.mode === 'kitchen') drawName(fx.name.text, fx.name.x, fx.name.y, .9 / cam.s, clamp(fx.name.t * 2), cam.x - W / 2 / s, cam.x + W / 2 / s, cam.y - (H - cam.pad) / s);
  for (const q of fx.splash) oval(q.x, q.y, 3, 3.6, rgb(mix(liquidColour(S), WHITE, .45)));
  if (sip && S.glass > .06 && fx.sip <= 0 && fx.dunk <= 0) drawScent(S.spices, GX, -140, 250, 1);
  if (S.mode === 'kitchen' && S.temp > .5 && fillOf(S) > .02) drawScent(S.spices, 0, pan.ly - 50, 210, (.25 + S.foam * .5) * clamp(S.temp * 2 - 1));
  for (const q of fx.steam) { const r = 34 + q.t * 74 * q.s; c.globalAlpha = Math.sin(Math.PI * q.t) * .26; c.drawImage(puff, q.x - r, q.y - r, r * 2, r * 2); } c.globalAlpha = 1;
  for (const q of fx.taps) line(rgb(WHITE, .5 * (1 - q.t)), 3, () => c.arc(q.x, q.y, 6 + q.t * 34, 0, TAU));
}
const sipLift = () => fx.sip > 0 ? Math.sin(clamp(fx.sip / 1.7) * Math.PI) : 0;
function drawBiscuit() { // over the glass, down, up, then towards you
  const t = 2.9 - fx.dunk, down = clamp((t - .55) / .35) * (1 - clamp((t - 1.5) / .4)), away = clamp((t - 2) / .5), inn = clamp(t / .5);
  c.save(); c.globalAlpha = 1 - clamp((t - 2.4) / .4); biscuit(GX + lerp(130, 6, inn), lerp(10, -205, inn) + down * 78 - away * 50, 1.5); c.restore();
}
let lastT = 0;
function frame(now) { const dt = Math.min(.05, (now - lastT) / 1000 || .016); lastT = now; T += dt; update(dt); render(dt); requestAnimationFrame(frame); }
function size() {
  D = Math.min(2, devicePixelRatio || 1); W = innerWidth || 1; H = innerHeight || 1; const was = wide; wide = W / H > 1.05; if (was !== wide || !items.water.p) layout();
  if (cv.width !== (W * D | 0) || cv.height !== (H * D | 0)) { cv.width = W * D | 0; cv.height = H * D | 0; }
}

/* ---------- input ---------- */
const toWorld = p => ({ x: (p.x - W / 2) / cam.s + cam.x, y: (p.y - H + cam.pad) / cam.s + cam.y });
const closeMix = () => { $('mixer').hidden = true; $('mix').setAttribute('aria-expanded', 'false'); };
cv.addEventListener('pointerdown', e => {
  if (e.button || !e.isPrimary) return; e.preventDefault(); closeMix(); showList(false);
  const q = toWorld({ x: e.clientX, y: e.clientY }); grab(hit(q.x, q.y), q.x, q.y);
});
cv.addEventListener('pointerup', () => Sound.start()); // phones only allow sound once the finger lifts
cv.addEventListener('contextmenu', e => e.preventDefault());

// The same things as real buttons, for keyboards and screen readers.
function keys() {
  const list = S.mode === 'home' ? [['', 'Begin']] : S.mode === 'serve' ? [] : S.mode === 'sip' ? [['glass', S.glass > .06 ? 'Take a sip' : 'Make another cup'], ['biscuit', 'Dunk a biscuit']]
    : [['water', 'Pour the water'], ['knob', 'Turn the stove knob'], ['mortar', 'Crush the ginger and add it'], ...WELLS.map(k => [k, 'Add ' + SPICES[k].toLowerCase()]), ['tea', 'Add the tea'], ['milk', 'Pour the milk'], ['sugar', 'Add a spoon of sugar'], ['pan', 'Stir and boil, then pour'], ['tray', 'Strain it into the glass']];
  const focus = $('keys').contains(document.activeElement);
  $('keys').replaceChildren(...list.map(([k, label]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => grab(k, 0, -190); return b; }));
  if (focus) $('keys').firstChild?.focus();
}
addEventListener('keydown', e => { if (e.key === 'Escape') { closeMix(); showList(false); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const n of ['pour', 'stir', 'shake', 'tip']) Sound.set(n, 0); });
$('again').onclick = () => { Sound.start(); begin(); };
$('list').onclick = () => { Sound.start(); closeMix(); showList($('todo').hidden); };
$('mix').onclick = () => { Sound.start(); showList(false); const m = $('mixer'); m.hidden = !m.hidden; $('mix').setAttribute('aria-expanded', String(!m.hidden)); };

const KEY = 'chai-asmr-sound';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Sound.vol)); } catch {} };
try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in Sound.vol) if (typeof v[k] === 'number') Sound.vol[k] = v[k]; } catch {}
for (const k in Sound.vol) { const i = $('v-' + k); i.value = Sound.vol[k] * 100; i.oninput = () => { Sound.start(); Sound.volume(k, i.value / 100); save(); }; }

addEventListener('resize', size);
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
function boot(d) { if (d && ['kitchen', 'serve', 'sip'].includes(d.mode)) S = { ...fresh(), ...d }; size(); layout(); requestAnimationFrame(frame); }
hot?.ready ? hot.ready(boot) : boot(hot?.data);
