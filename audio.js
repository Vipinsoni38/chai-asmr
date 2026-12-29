// There are no audio files. When the page opens, a "studio" (an OfflineAudioContext) records every
// sound once: a loop for each continuous sound, and one long strip with all the short ones.
// While you play, only those recordings are played back, which is very little work for a phone.
const Sound = (() => {
  const vol = { rain: .27, kitchen: .35, music: .15 };
  const R = (a, b) => a + Math.random() * (b - a), clamp1 = v => Math.max(-1, Math.min(1, v));
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;

  /* ---------- the studio ---------- */
  const noises = {};
  function noise(kind, rate) {
    const key = kind + rate; if (noises[key]) return noises[key];
    const n = rate * 3, buf = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: rate });
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c); let a = 0, b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'white') d[i] = w * .5;
        else if (kind === 'brown') { a = (a + .02 * w) / 1.02; d[i] = a * 3.2; }
        else { b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * .1848) * .12; }
      }
    }
    return noises[key] = buf;
  }
  function studio(seconds, echo, rate = 44100) {
    const ac = new Offline(2, Math.ceil(seconds * rate), rate), out = ac.createGain(); out.connect(ac.destination);
    if (echo) { // the room, recorded into the sound so it costs nothing later
      const n = rate * 1.3 | 0, buf = ac.createBuffer(2, n, rate), conv = ac.createConvolver(), wet = ac.createGain();
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * .35; d[i] = lp * Math.pow(1 - i / n, 3.2); } }
      conv.buffer = buf; wet.gain.value = echo; out.connect(conv).connect(wet).connect(ac.destination);
    }
    function voice(node, { g, dur, pan = 0, at = 0, attack = .003 }) {
      const a = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = clamp1(pan);
      a.gain.value = 0; a.gain.setValueAtTime(.0001, at); a.gain.exponentialRampToValueAtTime(Math.max(g, .0002), at + attack); a.gain.exponentialRampToValueAtTime(.0001, at + attack + dur);
      node.connect(a).connect(p).connect(out); return at;
    }
    const s = {
      ac, out,
      tone(f, f2, o) { const n = ac.createOscillator(), t = voice(n, o); n.frequency.setValueAtTime(f, t); n.frequency.exponentialRampToValueAtTime(f2, t + o.dur); n.start(t); n.stop(t + o.dur + (o.attack || .003) + .02); },
      hiss(f, f2, q, o) {
        const n = ac.createBufferSource(), b = ac.createBiquadFilter(); n.buffer = noise(o.kind || 'white', rate); n.loop = true; b.type = o.type || 'bandpass'; b.Q.value = q; n.connect(b);
        const t = voice(b, o); b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + o.dur); n.start(t, R(0, 2.5)); n.stop(t + o.dur + (o.attack || .003) + .02);
      },
      chime(fs, g, dur, at = 0, pan = 0) { fs.forEach((f, i) => s.tone(f, f, { g: g / (i + 1), dur: dur / (1 + i * .5), at, pan })); },
      bubble(f, g, at) { s.tone(f, f * R(1.25, 1.8), { g, dur: R(.03, .09), pan: R(-.6, .6), at, attack: .004 }); },
      grain(g, at, pan = R(-.5, .5), hz = R(3500, 8000)) { s.hiss(hz, hz * .7, 4.5, { g, dur: R(.008, .024), at, pan }); },
      bed(kind, level, ...filters) { // steady noise for the whole take
        const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = noise(kind, rate); n.loop = true; g.gain.value = level; let last = n;
        for (const [type, f, q] of filters) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || .7; last.connect(b); last = b; } last.connect(g).connect(out); n.start(0, R(0, 2));
      },
      crowd(perSecond, fn) { for (let t = R(0, 1 / perSecond); t < seconds - .15; t += R(.35, 1.65) / perSecond) fn(t); },
      take() { return new Promise(done => { ac.oncomplete = e => done(e.renderedBuffer); const p = ac.startRendering(); p?.catch?.(() => {}); }); }
    };
    return s;
  }
  // Join the end of a take to its beginning so it can repeat without a seam.
  function seamless(buf, len, ringing) {
    const sr = buf.sampleRate, n = len * sr | 0, x = buf.length - n, out = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: sr });
    for (let c = 0; c < 2; c++) {
      const a = buf.getChannelData(c), o = out.getChannelData(c); o.set(a.subarray(0, n));
      for (let i = 0; i < x && i < n; i++) { const k = i / x; o[i] = ringing ? a[i] + a[n + i] : a[i] * Math.sin(k * Math.PI / 2) + a[n + i] * Math.cos(k * Math.PI / 2); }
    }
    return out;
  }

  /* ---------- continuous sounds ---------- */
  // bus, seconds, room, what to record. base: the pitch it was recorded at, for sounds that bend.
  const LOOPS = {
    rain: { to: 'rain', len: 13, echo: .03, make(s) { s.bed('pink', .42, ['lowpass', 2600], ['highpass', 260]); s.bed('brown', .2, ['lowpass', 320]); s.crowd(9, t => { const f = R(900, 3400); s.tone(f, f * .8, { g: R(.008, .045), dur: R(.02, .06), pan: R(-1, 1), at: t }); }); } },
    flame: { to: 'kitchen', len: 5, echo: 0, make(s) { s.bed('pink', 1, ['bandpass', 520, .6]); } },
    pour: { to: 'kitchen', len: 9, echo: .03, base: 900, make(s) { s.bed('white', .6, ['bandpass', 900, 1.1], ['lowpass', 4200]); s.crowd(14, t => s.bubble(R(330, 1050), R(.3, .85), t)); } },
    simmer: { to: 'kitchen', len: 13, echo: .03, base: 300, make(s) { s.bed('brown', .8, ['bandpass', 240, .8]); s.crowd(9, t => s.bubble(R(170, 520), R(.2, .7), t)); } },
    fizz: { to: 'kitchen', len: 6, echo: 0, make(s) { s.crowd(34, t => s.grain(R(.4, 1.6), t, R(-.9, .9), R(5000, 9500))); } },
    shake: { to: 'kitchen', len: 6, echo: .02, make(s) { s.crowd(42, t => s.grain(R(.8, 2.8), t, R(-.7, .7))); } },
    stir: { to: 'kitchen', len: 7, echo: .02, base: 2000, make(s) { s.bed('white', 1, ['bandpass', 2000, 2.2]); s.crowd(5, t => s.bubble(R(300, 700), R(.3, .7), t)); } },
    tip: { to: 'kitchen', len: 5, echo: .03, make(s) { s.crowd(7, t => s.hiss(R(900, 1500), R(1800, 2600), 1.6, { g: R(.25, .5), dur: R(.08, .2), attack: .03, pan: R(-.4, .4), at: t })); s.crowd(26, t => s.grain(R(.5, 1.6), t)); s.crowd(13, t => s.bubble(R(350, 800), R(.2, .5), t)); } },
    // Tanpura (Pa, Sa, Sa, low Sa) with a few plucked notes from raag Megh, the rain raga
    music: { to: 'music', len: 49.2, tail: 7, ringing: true, echo: .3, rate: 22050, make(s) {
      const h = 24, re = new Float32Array(h), im = new Float32Array(h); for (let i = 1; i < h; i++) im[i] = (i % 5 === 0 ? 1.5 : 1) / Math.pow(i, 1.05); const wave = s.ac.createPeriodicWave(re, im);
      for (let i = 0, t = 0; i < 32; i++) {
        const o = s.ac.createOscillator(), b = s.ac.createBiquadFilter(), g = s.ac.createGain(); o.setPeriodicWave(wave); o.frequency.value = [103.83, 138.59, 138.59, 69.3][i % 4] * R(.9985, 1.0015);
        b.type = 'lowpass'; b.Q.value = 3; b.frequency.setValueAtTime(350, t); b.frequency.linearRampToValueAtTime(1500, t + 1); b.frequency.exponentialRampToValueAtTime(300, t + 6);
        g.gain.value = 0; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.11, t + .06); g.gain.exponentialRampToValueAtTime(.0001, t + 6.5); o.connect(b).connect(g).connect(s.out); o.start(t); o.stop(t + 6.6); t += i % 4 === 3 ? 2.1 : 1.35;
      }
      for (const start of [7, 19, 30, 41]) { const sc = [0, 2, 5, 7, 10, 12, 14]; let i = R(1, 6) | 0, t = start; for (let n = R(3, 6) | 0; n--;) { const f = 277.18 * Math.pow(2, sc[i] / 12); s.chime([f, f * 2.003, f * 3.01], .11, 2.6, t); t += R(.35, .95); i = Math.max(0, Math.min(6, i + (Math.random() < .6 ? -1 : 1))); } }
    } }
  };

  /* ---------- short sounds, all on one strip ---------- */
  const BODY = { water: [[610, 1470, 2350], .24, 1.3], milk: [[2080, 3350, 5200], .15, .5], tea: [[470, 1270, 2210], .22, .25], sugar: [[1900, 2870], .15, .5], mortar: [[185, 410], .5, .16],
    pan: [[540, 1130, 1980], .22, 1], dabba: [[1350, 2750, 4100], .14, .6], tray: [[820, 1960, 3100], .15, .9], tile: [[1650, 2900], .22, .08], window: [[930, 2240], .24, .13], counter: [[230, 380], .5, .08], leaf: [[300], .04, .05] };
  const SHOTS = { // seconds, how many different takes, what to record
    bubble: [.2, 8, (s, t) => s.bubble(450, .8, t)],
    grit: [.12, 8, (s, t) => { s.grain(R(1, 2.2), t, 0); if (Math.random() < .5) s.grain(R(.4, 1), t + R(.01, .05), 0); }],
    pound: [.9, 4, (s, t) => { s.tone(210, 92, { g: .8, dur: .15, attack: .005, at: t }); s.tone(870, 840, { g: .14, dur: .09, at: t }); s.hiss(1900, 900, 1, { g: .6, dur: .07, attack: .006, at: t }); for (let i = 0; i < 12; i++) s.grain(R(.3, .9), t + R(.01, .22), R(-.4, .4), R(1800, 5000)); }],
    stone: [.6, 2, (s, t) => { s.chime([185, 410], .8, .16, t); s.hiss(2600, 1500, 1.2, { g: .3, dur: .02, at: t }); }],
    plop: [.7, 4, (s, t) => { s.tone(300, 620, { g: .8, dur: .11, attack: .006, at: t }); s.bubble(R(500, 800), .5, t + .07); s.bubble(R(700, 1100), .3, t + .13); s.hiss(1800, 900, .8, { g: .3, dur: .12, at: t }); }],
    tick: [.3, 2, (s, t) => { s.hiss(3800, 3000, 3, { g: 1.6, dur: .018, at: t }); s.tone(1500, 900, { g: .3, dur: .02, at: t }); }],
    whoosh: [1.4, 1, (s, t) => { s.hiss(160, 620, .7, { kind: 'pink', g: 1.4, dur: .55, attack: .07, at: t }); s.tone(75, 48, { g: .6, dur: .3, attack: .02, at: t }); }],
    clink: [.9, 3, (s, t) => { const f = R(2300, 2700); s.chime([f, f * 1.52, f * 2.37], .06, .5, t); }],
    taps: [1.5, 1, (s, t) => { for (const a of [.02, .39]) s.chime([1240, 1893, 2960], .13, .7, t + a); }],
    glass: [1.5, 1, (s, t) => s.chime([1870, 2990, 4720], .34, .9, t)],
    rest: [.8, 1, (s, t) => { s.tone(150, 96, { g: .35, dur: .12, at: t }); s.chime([620, 988], .09, .5, t); }],
    enough: [2.2, 1, (s, t) => s.chime([554, 1109, 1663], .11, 1.8, t)],
    pinch: [.4, 3, (s, t) => { for (let i = 0; i < 7; i++) s.grain(R(.5, 1.5), t + R(0, .13)); }],
    sugar: [1.1, 2, (s, t) => { for (let i = 0; i < 30; i++) s.grain(R(.4, 1.5), t + Math.sqrt(Math.random()) * .75); }],
    sip: [1.7, 1, (s, t) => { for (let i = 0; i < 9; i++) s.hiss(R(900, 1500) + i * 130, 1900 + i * 160, 2.4, { g: .22 + i * .03, dur: .06, attack: .02, at: t + i * .065 }); s.tone(170, 110, { g: .35, dur: .1, at: t + 1 }); }],
    crunch: [1.2, 1, (s, t) => { s.hiss(2600, 1200, 1, { g: 1.4, dur: .03, at: t }); for (let n = 0; n < 3; n++) for (let i = 0; i < 10; i++) s.grain(R(.3, 1) / (n + 1), t + n * .3 + R(0, .1), R(-.4, .4), R(1500, 4200)); }]
  };
  for (const k in BODY) SHOTS['touch-' + k] = [BODY[k][2] + .5, 1, (s, t) => { const [fs, g, d] = BODY[k]; s.chime(fs, g, d, t); s.hiss(2600, 1500, 1.2, { g: .3, dur: .02, at: t }); if (k === 'leaf') for (let i = 0; i < 14; i++) s.grain(R(.25, .6), t + R(0, .25)); }];

  /* ---------- recording session ---------- */
  const tapes = {}, slots = {}; let strip, thunder, onTape = () => {};
  async function record() {
    let end = 0; for (const k in SHOTS) { slots[k] = []; for (let i = 0; i < SHOTS[k][1]; i++) { slots[k].push(end); end += SHOTS[k][0]; } }
    const s = studio(end + .2, .04); for (const k in SHOTS) for (const t of slots[k]) SHOTS[k][2](s, t); strip = await s.take();
    for (const k in LOOPS) {
      const l = LOOPS[k], extra = l.tail || .6; let take, rate = l.rate || 44100;
      try { const a = studio(l.len + extra, l.echo, rate); l.make(a); take = await a.take(); } catch { const a = studio(l.len + extra, l.echo); l.make(a); take = await a.take(); }
      tapes[k] = seamless(take, l.len, l.ringing); onTape(k);
    }
    const th = studio(8, 0, 22050); th.hiss(130, 45, .3, { kind: 'brown', type: 'lowpass', g: .55, dur: 6, attack: 1.4, pan: R(-.6, .6) }); thunder = await th.take();
  }
  const ready = Offline ? record().catch(e => console.warn('Sound could not be prepared', e)) : Promise.resolve();

  /* ---------- playing back ---------- */
  // Phones play softer, with the bright edge taken off: small speakers and earphones make it sharp.
  const PHONE = matchMedia('(pointer: coarse)').matches, MASTER = PHONE ? .44 : .62;
  // With the finished cup the tanpura comes forward and the rain steps back.
  const REST = { music: 3, rain: .7 }; let resting = false;
  const mixed = k => vol[k] * (resting && REST[k] || 1);
  let ac, out; const bus = {}, decks = {}, want = {}; let voices = 0;
  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC || !Offline) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ac = new AC({ latencyHint: .04 }); ac.resume();
    out = ac.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(MASTER, ac.currentTime, .8);
    const guard = ac.createDynamicsCompressor(); guard.threshold.value = -14; guard.ratio.value = 6; guard.connect(ac.destination);
    if (PHONE) { const soft = ac.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 4500; soft.gain.value = -4; out.connect(soft).connect(guard); } else out.connect(guard);
    for (const k in vol) { bus[k] = ac.createGain(); bus[k].gain.value = mixed(k); bus[k].connect(out); }
    want.rain = [1]; want.music = [1]; onTape = roll; for (const k in tapes) roll(k);
    setInterval(() => { if (thunder && ac.state === 'running' && Math.random() < .013) { const n = ac.createBufferSource(); n.buffer = thunder; n.connect(bus.rain); n.start(); } }, 1000);
  }
  function roll(k) { // put a loop on; it stays silent until something asks for it
    if (decks[k]) return; const l = LOOPS[k], n = ac.createBufferSource(), g = ac.createGain(); n.buffer = tapes[k]; n.loop = true; g.gain.value = 0; let last = n.connect(g), p;
    if ((k === 'stir' || k === 'pour') && ac.createStereoPanner) { p = ac.createStereoPanner(); last = last.connect(p); } last.connect(bus[l.to]); n.start();
    decks[k] = { n, g, p, v: 0, rate: 1, at: -1, side: 0, sideAt: -1 }; if (want[k]) set(k, ...want[k]);
  }
  // The game calls this every frame; only real changes reach the audio thread.
  function set(k, v, hz) {
    want[k] = [v, hz]; const d = decks[k]; if (!d) return; const t = ac.currentTime, off = !v && d.v; if (!off && t - d.at < .08) return;
    if (off || Math.abs(v - d.v) > .01) { d.v = v; d.at = t; d.g.gain.setTargetAtTime(v, t, .1); }
    const rate = hz && LOOPS[k].base ? Math.max(.65, Math.min(1.9, hz / LOOPS[k].base)) : 1; if (v && Math.abs(rate - d.rate) > .025) { d.rate = rate; d.at = t; d.n.playbackRate.setTargetAtTime(rate, t, .12); }
  }
  function lean(k, v) { const d = decks[k]; if (!d?.p || Math.abs(v - d.side) < .05 || ac.currentTime - d.sideAt < .08) return; d.side = v; d.sideAt = ac.currentTime; d.p.pan.setTargetAtTime(v, ac.currentTime, .06); }
  function play(k, level = 1, pan = 0, rate = 1) { // cut one short sound from the strip
    if (!ac || !strip || !slots[k] || voices > 14) return;
    const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = strip; n.playbackRate.value = rate; g.gain.value = level; let last = n.connect(g), p;
    if (pan && ac.createStereoPanner) { p = ac.createStereoPanner(); p.pan.value = clamp1(pan); last = last.connect(p); } last.connect(bus.kitchen);
    voices++; n.onended = () => { voices--; g.disconnect(); p?.disconnect(); }; const list = slots[k]; n.start(0, list[Math.random() * list.length | 0], SHOTS[k][0] - .02);
  }

  return {
    start, set, lean, vol, ready,
    volume(k, v) { vol[k] = v; if (ac) bus[k].gain.setTargetAtTime(mixed(k), ac.currentTime, .05); },
    rested(on) { if (on === resting) return; resting = on; if (ac) for (const k in REST) bus[k].gain.setTargetAtTime(mixed(k), ac.currentTime, 2); },
    touch(kind, pan = 0, soft = 1) { play('touch-' + (BODY[kind] ? kind : 'counter'), soft * 1.4, pan, R(.97, 1.03)); },
    pound(crushed, side = 0) { const pan = side * .3 + R(-.5, .5); play('pound', R(1.05, 1.25), pan, R(.94, 1.06)); play('pinch', .4 + crushed, pan, R(.6, .8)); }, // each strike lands somewhere new
    stone(side = 0) { play('stone', .8, side, R(.95, 1.05)); },
    // One small sound for each small thing you see: a bubble breaking, a grain landing.
    bubble(hz, level = 1) { play('bubble', level * .6, R(-.75, .75), hz / 450); }, grit(level = 1) { play('grit', level, R(-.7, .7), R(.8, 1.25)); },
    plop(big = 1) { play('plop', 1.4, R(-.3, .3), 1 / big); },
    tick() { play('tick', 1.4); }, whoosh() { play('whoosh'); }, taps() { play('taps', 1.5); }, rest() { play('rest'); }, glass() { play('glass'); }, enough() { play('enough'); },
    clink(level = 1) { play('clink', level * 1.8, R(-.6, .6), R(.95, 1.05)); }, pinch(pan) { play('pinch', 1.7, pan); }, sugar() { play('sugar', 1.7); }, sip() { play('sip', 1.6); }, crunch() { play('crunch', 1.6); }
  };
})();
