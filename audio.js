// Every sound is synthesised here; there are no audio files.
const Sound = (() => {
  let ac, out, reverb, noise = {}, bus = {}, loops = {}, wave;
  const vol = { rain: .45, kitchen: 1, music: .15 };
  const clamp1 = v => Math.max(-1, Math.min(1, v));
  const R = (a, b) => a + Math.random() * (b - a);

  function makeNoise(kind) {
    const n = ac.sampleRate * 5, buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let a = 0, b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'white') d[i] = w * .5;
        else if (kind === 'brown') { a = (a + .02 * w) / 1.02; d[i] = a * 3.2; }
        else { b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * .1848) * .12; }
      }
      // Blend the tail into the head so the loop has no click.
      const f = ac.sampleRate * .05 | 0;
      for (let i = 0; i < f; i++) d[n - f + i] = d[n - f + i] * (1 - i / f) + d[0] * (i / f);
    }
    return buf;
  }

  function impulse() {
    const n = ac.sampleRate * 2.4 | 0, buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * .35; d[i] = lp * Math.pow(1 - i / n, 3.2); }
    }
    return buf;
  }

  function loop(name, kind, to, filters) {
    const src = ac.createBufferSource(); src.buffer = noise[kind]; src.loop = true;
    const g = ac.createGain(); g.gain.value = 0;
    let node = src; const fs = [];
    for (const [type, f, q] of filters) {
      const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || .7;
      node.connect(b); node = b; fs.push(b);
    }
    const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    node.connect(g).connect(p).connect(bus[to]); src.start(0, R(0, 4));
    loops[name] = { g, f: fs[0], p: p.pan };
  }

  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ac = new AC(); ac.resume();
    out = ac.createGain(); out.gain.value = 0;
    out.gain.setTargetAtTime(.9, ac.currentTime, .8);
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    out.connect(comp).connect(ac.destination);
    reverb = ac.createConvolver(); reverb.buffer = impulse();
    const wet = ac.createGain(); wet.gain.value = .5; reverb.connect(wet).connect(out);
    for (const [k, send] of [['rain', .05], ['kitchen', .16], ['music', .6]]) {
      bus[k] = ac.createGain(); bus[k].gain.value = vol[k]; bus[k].connect(out);
      const s = ac.createGain(); s.gain.value = send; bus[k].connect(s).connect(reverb);
    }
    for (const k of ['white', 'pink', 'brown']) noise[k] = makeNoise(k);
    const h = 24, re = new Float32Array(h), im = new Float32Array(h);
    for (let i = 1; i < h; i++) im[i] = (i % 5 === 0 ? 1.5 : 1) / Math.pow(i, 1.05);
    wave = ac.createPeriodicWave(re, im);

    loop('rain', 'pink', 'rain', [['lowpass', 2600], ['highpass', 260]]);
    loop('rainlow', 'brown', 'rain', [['lowpass', 320]]);
    loop('flame', 'pink', 'kitchen', [['bandpass', 520, .6]]);
    loop('pour', 'white', 'kitchen', [['bandpass', 900, 1.1], ['lowpass', 4200]]);
    loop('simmer', 'brown', 'kitchen', [['bandpass', 240, .8]]);
    loop('stir', 'white', 'kitchen', [['bandpass', 2300, 2.2]]);
    set('rain', .42); set('rainlow', .2);
    setInterval(ambient, 200);
  }

  function set(name, v, f, k = .12) {
    if (!ac) return;
    const l = loops[name]; l.g.gain.setTargetAtTime(v, ac.currentTime, k);
    if (f) l.f.frequency.setTargetAtTime(f, ac.currentTime, .1);
  }

  const lean = (name, v) => { const p = ac && loops[name].p; if (p) p.setTargetAtTime(v, ac.currentTime, .06); };

  function voice(node, { g, dur, pan = 0, at = 0, attack = .003, to = 'kitchen' }) {
    if (to === 'kitchen') g *= 5; // close-up sounds sit in front of the rain
    const t = ac.currentTime + at, a = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    if (p.pan) p.pan.value = pan;
    a.gain.setValueAtTime(.0001, t);
    a.gain.exponentialRampToValueAtTime(Math.max(g, .0002), t + attack);
    a.gain.exponentialRampToValueAtTime(.0001, t + attack + dur);
    node.connect(a).connect(p).connect(bus[to]);
    return t;
  }
  function tone(f, f2, o) {
    if (!ac) return;
    const s = ac.createOscillator(); if (o.wave) s.setPeriodicWave(o.wave);
    const t = voice(s, o), end = t + o.dur + (o.attack || .003);
    s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f2, t + o.dur);
    s.start(t); s.stop(end + .02);
  }
  function hiss(f, f2, q, o) {
    if (!ac) return;
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise[o.kind || 'white']; s.loop = true;
    b.type = o.type || 'bandpass'; b.Q.value = q; s.connect(b);
    const t = voice(b, o), end = t + o.dur + (o.attack || .003);
    b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + o.dur);
    s.start(t, R(0, 4)); s.stop(end + .02);
  }

  // A bubble rings at a pitch set by its size, bending upward as it closes.
  const bubble = (f, g = .1, at = 0) => tone(f, f * R(1.25, 1.8), { g, dur: R(.03, .09), pan: R(-.5, .5), at });
  const chime = (fs, g, dur, at = 0, to = 'kitchen', pan = .15) => fs.forEach((f, i) => tone(f, f, { g: g / (i + 1), dur: dur / (1 + i * .5), at, to, pan }));

  let nextDrone = 0, droneI = 0, nextTune = 9, nextThunder = 35;
  function ambient() {
    if (ac.state !== 'running') return;
    const now = ac.currentTime;
    // Drops on the sill.
    for (let i = 0; i < 3; i++) if (Math.random() < .55) {
      const f = R(900, 3400); tone(f, f * .8, { g: R(.008, .045), dur: R(.02, .06), pan: R(-1, 1), at: R(0, .2), to: 'rain' });
    }
    if (now > nextThunder) {
      nextThunder = now + R(50, 110);
      hiss(130, 45, .3, { kind: 'brown', type: 'lowpass', g: .55, dur: 6, attack: 1.4, pan: R(-.6, .6), to: 'rain' });
    }
    // Tanpura: Pa, Sa, Sa, low Sa.
    if (nextDrone < now) nextDrone = now + .1;
    while (nextDrone < now + 1.4) {
      const f = [103.83, 138.59, 138.59, 69.3][droneI++ % 4];
      const s = ac.createOscillator(), b = ac.createBiquadFilter();
      s.setPeriodicWave(wave); s.frequency.value = f * R(.9985, 1.0015);
      b.type = 'lowpass'; b.Q.value = 3; s.connect(b);
      const at = nextDrone - now, t = voice(b, { g: .11, dur: 6.5, attack: .06, at, pan: R(-.3, .3), to: 'music' });
      b.frequency.setValueAtTime(350, t); b.frequency.linearRampToValueAtTime(1500, t + 1); b.frequency.exponentialRampToValueAtTime(300, t + 6);
      s.start(t); s.stop(t + 6.7);
      nextDrone += droneI % 4 ? 1.35 : 2.1;
    }
    // Now and then a few plucked notes from raag Megh, the rain raga.
    if (now > nextTune) {
      nextTune = now + R(8, 15);
      const sc = [0, 2, 5, 7, 10, 12, 14]; let i = R(1, 6) | 0, at = 0;
      for (let n = R(3, 6) | 0; n--;) {
        const f = 277.18 * Math.pow(2, sc[i] / 12); chime([f, f * 2.003, f * 3.01], .11, 2.6, at, 'music');
        at += R(.35, .95); i = Math.max(0, Math.min(6, i + (Math.random() < .6 ? -1 : 1)));
      }
    }
  }

  // What each thing sounds like under a fingertip: partials, level, ring time.
  const BODY = { water: [[610, 1470, 2350], .022, 1.3], milk: [[2080, 3350, 5200], .014, .5], tea: [[470, 1270, 2210], .02, .25], sugar: [[1900, 2870], .014, .5], mortar: [[185, 410], .05, .16],
    pan: [[540, 1130, 1980], .02, 1], dabba: [[1350, 2750, 4100], .013, .6], tray: [[820, 1960, 3100], .014, .9], tile: [[1650, 2900], .02, .08], window: [[930, 2240], .022, .13], counter: [[230, 380], .05, .08], leaf: [[300], .004, .05] };

  return {
    touch(kind, pan = 0, soft = 1) {
      if (!ac) return; soft *= 2.2; const [fs, g, d] = BODY[kind] || BODY.counter, j = R(.97, 1.03);
      chime(fs.map(f => f * j), g * soft, d, 0, 'kitchen', clamp1(pan)); hiss(2600 * j, 1500, 1.2, { g: .03 * soft, dur: .02, pan: clamp1(pan) });
      if (kind === 'leaf') for (let i = 0; i < 12; i++) hiss(R(3000, 7000), 4000, 2, { g: R(.02, .06), dur: .03, at: R(0, .25), pan: clamp1(pan) });
    },
    enough() { chime([554, 1109, 1663], .022, 1.8); }, // a quiet note when the amount suits the pan
    scrape() { hiss(R(900, 1500), R(1800, 2600), 1.6, { g: R(.05, .11), dur: R(.08, .2), attack: .03, pan: R(-.4, .4) }); },
    start, set, lean, vol,
    get ctx() { return ac; },
    volume(k, v) { vol[k] = v; if (ac) bus[k].gain.setTargetAtTime(v, ac.currentTime, .05); },
    bubble,
    plop(big = 1) { if (!ac) return; tone(300 / big, 620 / big, { g: .32, dur: .11 }); bubble(R(500, 800), .12, .07); bubble(R(700, 1100), .07, .13); hiss(1800, 900, .8, { g: .07, dur: .12 }); },
    tick() { hiss(3800, 3000, 3, { g: .5, dur: .018 }); tone(1500, 900, { g: .1, dur: .02 }); },
    whoosh() { hiss(160, 620, .7, { kind: 'pink', g: .45, dur: .55, attack: .07 }); tone(75, 48, { g: .14, dur: .3, attack: .02 }); },
    pound(k, side = 0) {
      const pan = clamp1(side * .3 + R(-.5, .5)); // each strike lands somewhere new
      tone(210, 92, { g: .42, dur: .15, pan }); tone(870, 840, { g: .03, dur: .09, pan }); hiss(1900, 900, 1, { g: .18, dur: .07, attack: .006, pan });
      for (let i = 0; i < 7 + k * 6; i++) hiss(R(1800, 5200), R(1500, 3000), 4, { g: R(.04, .16), dur: R(.008, .025), at: R(.01, .22), pan: clamp1(pan + R(-.3, .3)) });
    },
    grain() { hiss(R(4200, 8800), R(3500, 6000), 5, { g: R(.12, .4), dur: R(.008, .024), at: R(0, .05), pan: R(-.4, .4) }); },
    clink(g = .05) { const f = R(2300, 2700); chime([f, f * 1.52, f * 2.37], g, .5); },
    glass() { chime([1870, 2990, 4720], .09, .9); },
    // Two soft taps of the spoon on the rim, and the pan coming to rest.
    taps() { for (const at of [.05, .42]) chime([1240, 1893, 2960], .026, .7, at); },
    rest() { tone(150, 96, { g: .07, dur: .12 }); chime([620, 988], .018, .5); },
    fizz() { hiss(R(5000, 9500), R(4000, 7000), 6, { g: R(.02, .09), dur: R(.004, .012), at: R(0, .05), pan: R(-.9, .9) }); },
    pop() { tone(R(900, 1300), R(1500, 1900), { g: .04, dur: .03 }); },
    sip() { for (let i = 0; i < 9; i++) hiss(R(900, 1500) + i * 130, 1900 + i * 160, 2.4, { g: .045 + i * .006, dur: .06, attack: .02, at: i * .065 }); tone(170, 110, { g: .07, dur: .1, at: 1 }); },
    crunch() { hiss(2600, 1200, 1, { g: .6, dur: .03 }); for (let n = 0; n < 3; n++) for (let i = 0; i < 10; i++) hiss(R(1200, 4200), 1000, 3, { g: R(.04, .14) / (n + 1), dur: .018, at: n * .3 + R(0, .1) }); }
  };
})();
