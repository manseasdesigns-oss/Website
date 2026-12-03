/* =========================================================
   MANSEAS — SOUND
   Everything you hear is synthesised live in the browser (Web Audio):
   no audio files, no downloads, no licensing.

   Moods
     calm    landing + fiction : slow evolving pad, soft glass chimes, air
     bright  non-fiction       : lighter, clearer, more crystalline
     dark    Richard           : drone, heartbeat, tension, music-box, epic swells

   Sequences
     dive()   fiction -> Richard : heartbeat that accelerates, rising tension
     impact() the screen goes black : boom, then the heartbeat settles
     slit()/epic()  eyelids part / open on the world of Richard

   The sound is never forced: it fades in softly, waits for a first
   interaction when the browser requires one, and a toggle (bottom-left)
   remembers the visitor's choice.
   ========================================================= */
(() => {
  'use strict';
  const EMBEDDED = window.top !== window;          // mobile-preview frames stay silent
  const AC = EMBEDDED ? null : (window.AudioContext || window.webkitAudioContext);
  const root = document.documentElement;
  const KEY = 'mx-music';

  /* ---------- tiny storage helpers ---------- */
  const pref = {
    get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  };
  let FROM_DIVE = false;
  try { FROM_DIVE = sessionStorage.getItem('mx') === 'richard'; } catch (e) {}

  const MOOD = root.dataset.mxMood || (root.dataset.mxTheme === 'dark' ? 'dark' : 'calm');

  /* ---------- toggle button ---------- */
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mx-sound';
  btn.innerHTML = '<i></i><i></i><i></i><i></i><span class="tip"></span>';
  const tip = btn.querySelector('.tip');
  let tipTimer;
  function setState(s, say) {
    btn.dataset.state = s;
    const label = s === 'on' ? 'Sound on' : s === 'wait' ? 'Tap for sound' : 'Sound off';
    btn.setAttribute('aria-label', label + ' — toggle ambient sound');
    btn.setAttribute('aria-pressed', String(s === 'on'));
    tip.textContent = say || label;
    btn.classList.add('hint');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => btn.classList.remove('hint'), s === 'wait' ? 6000 : 2600);
  }
  function mount() { if (!btn.isConnected) document.body.appendChild(btn); }

  /* ---------- audio graph ---------- */
  let ctx, out, bus, wet, analyser, noiseBuf, began = false, decided = false, engine = null, diveEngine = null;
  const VOL = 0.85;

  function makeIR(sec, decay) {
    const sr = ctx.sampleRate, len = Math.floor(sr * sec);
    const buf = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (t < 0.01 ? t / 0.01 : 1);
      }
    }
    return buf;
  }

  function ensureCtx() {
    if (ctx) return ctx;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'playback' });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 22; comp.ratio.value = 5; comp.attack.value = 0.012; comp.release.value = 0.35;
    out = ctx.createGain(); out.gain.value = 0;
    analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
    bus = ctx.createGain();
    const dry = ctx.createGain(); dry.gain.value = 0.72;
    const conv = ctx.createConvolver(); conv.buffer = makeIR(4.4, 2.6);
    wet = ctx.createGain(); wet.gain.value = MOOD === 'dark' ? 0.62 : 0.5;
    bus.connect(dry); dry.connect(comp);
    bus.connect(conv); conv.connect(wet); wet.connect(comp);
    comp.connect(out); out.connect(analyser); analyser.connect(ctx.destination);

    const n = ctx.sampleRate * 3;
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  const now = () => ctx.currentTime;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];

  function fade(param, value, tc = 0.4, t = now()) {
    param.cancelScheduledValues(t);
    param.setTargetAtTime(value, t, tc);
  }

  /* ---------- engine container (so a mood can be stopped cleanly) ---------- */
  function makeEngine(level = 1) {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(bus);
    const e = {
      g, alive: true, timers: [], nodes: [],
      every(fn, ms) { const id = setInterval(fn, ms); e.timers.push(id); return id; },
      after(fn, ms) { const id = setTimeout(fn, ms); e.timers.push(id); return id; },
      track(n) { e.nodes.push(n); return n; },
      up(sec = 3) { fade(g.gain, level, sec / 3); },
      stop(sec = 2) {
        if (!e.alive) return; e.alive = false;
        e.timers.forEach(id => { clearInterval(id); clearTimeout(id); });
        fade(g.gain, 0, sec / 4);
        setTimeout(() => { e.nodes.forEach(n => { try { n.stop(); } catch (_) {} }); try { g.disconnect(); } catch (_) {} }, sec * 1000 + 600);
      }
    };
    return e;
  }

  /* ---------- building blocks ---------- */
  function pan(node, dest, p) {
    if (ctx.createStereoPanner) { const s = ctx.createStereoPanner(); s.pan.value = p; node.connect(s); s.connect(dest); }
    else node.connect(dest);
  }

  function padVoice(dest, freq, t, dur, o = {}) {
    const { peak = 0.03, cut = 900, type = 'triangle', detune = 6, a = 3, r = 4, p = rand(-0.6, 0.6) } = o;
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.3;
    [-detune, detune].forEach(c => {
      const os = ctx.createOscillator(); os.type = type; os.frequency.value = freq; os.detune.value = c;
      os.connect(f); os.start(t); os.stop(t + dur + r + 0.2);
    });
    f.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur - r * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + r);
    pan(g, dest, p);
  }

  function chime(dest, freq, t, o = {}) {
    const { peak = 0.05, decay = 5, p = rand(-0.8, 0.8) } = o;
    const mix = ctx.createGain(); mix.gain.value = 1;
    [[1, 1], [2.0, 0.28], [3.01, 0.12], [4.17, 0.05]].forEach(([r, v]) => {
      const os = ctx.createOscillator(), g = ctx.createGain();
      os.type = 'sine'; os.frequency.value = freq * r;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak * v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay / (r * 0.7 + 0.3));
      os.connect(g); g.connect(mix); os.start(t); os.stop(t + decay + 0.2);
    });
    pan(mix, dest, p);
  }

  function noise(dest, t, dur) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    s.start(t, rand(0, 1.5)); s.stop(t + dur);
    return s;
  }

  function thump(dest, t, g = 0.8, f0 = 130, f1 = 44, len = 0.36) {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.7);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(g, t + 0.012);
    a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(a); a.connect(dest); o.start(t); o.stop(t + len + 0.05);
    // soft body click
    const n = noise(dest, t, 0.06), f = ctx.createBiquadFilter(), ng = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 320;
    ng.gain.setValueAtTime(g * 0.28, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    n.connect(f); f.connect(ng); ng.connect(dest);
  }
  function heartbeat(dest, t, g = 0.8, gap = 0.3) {
    thump(dest, t, g);
    thump(dest, t + gap, g * 0.68, 118, 40, 0.32);
  }

  function boom(dest, t, g = 1) {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(26, t + 1.4);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    o.connect(a); a.connect(dest); o.start(t); o.stop(t + 2.4);
    const n = noise(dest, t, 2), f = ctx.createBiquadFilter(), ng = ctx.createGain();
    f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(90, t + 1.6);
    ng.gain.setValueAtTime(g * 0.55, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    n.connect(f); f.connect(ng); ng.connect(dest);
    // low gong
    [1, 2.76, 5.4, 8.93].forEach((r, i) => {
      const go = ctx.createOscillator(), gg = ctx.createGain();
      go.type = 'sine'; go.frequency.value = 73.4 * r;
      gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(g * 0.1 / (i + 1), t + 0.03); gg.gain.exponentialRampToValueAtTime(0.0001, t + 5);
      go.connect(gg); gg.connect(dest); go.start(t); go.stop(t + 5.2);
    });
  }

  function riser(dest, t, dur, peak = 0.25, fromHz = 200, toHz = 7000) {
    const n = noise(dest, t, dur + 0.1), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.Q.value = 1.1;
    f.frequency.setValueAtTime(fromHz, t); f.frequency.exponentialRampToValueAtTime(toHz, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.95); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
    n.connect(f); f.connect(g); g.connect(dest);
    return g;
  }

  function sawStack(dest, t, freqs, dur, o = {}) {
    const { peak = 0.12, from = 300, to = 3200, a = 0.6, r = 2.5, glide = 1, detune = 9 } = o;
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'lowpass'; f.Q.value = 0.6;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + Math.max(0.2, dur * 0.9));
    freqs.forEach(fr => [-detune, detune].forEach(c => {
      const os = ctx.createOscillator(); os.type = 'sawtooth';
      os.frequency.setValueAtTime(fr, t);
      if (glide !== 1) os.frequency.exponentialRampToValueAtTime(fr * glide, t + dur);
      os.detune.value = c; os.connect(f); os.start(t); os.stop(t + dur + r + 0.2);
    }));
    f.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur - 0.05));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + r);
    g.connect(dest);
    return g;
  }

  /* =========================================================
     CALM / BRIGHT  (landing, fiction, non-fiction)
     ========================================================= */
  const CHORDS = {
    calm: [[48, 55, 59, 62, 64], [45, 52, 55, 59, 60], [41, 48, 52, 55, 57], [43, 50, 52, 57, 59]],      // Cmaj9 · Am9 · Fmaj9 · G6/9
    bright: [[43, 50, 57, 59, 62], [42, 50, 57, 64, 69], [40, 52, 59, 62, 66], [48, 55, 59, 62, 66]]     // Gmaj9 · D(add9)/F# · Em9 · Cmaj7#11
  };
  const PENTA = { calm: [0, 2, 4, 7, 9], bright: [7, 9, 11, 2, 4] };

  function calmEngine(kind) {
    const bright = kind === 'bright';
    const e = makeEngine(bright ? 1.3 : 1.25);
    const chords = CHORDS[kind], penta = PENTA[kind];
    const chordDur = bright ? 7.5 : 9;
    let idx = 0, nextChord = now() + 0.1, nextChime = now() + (bright ? 2.5 : 4);

    // air: slow breathing filtered noise
    const air = noise(e.g, now(), 3600), af = ctx.createBiquadFilter(), ag = ctx.createGain();
    air.loop = true; e.track(air);
    af.type = 'bandpass'; af.frequency.value = bright ? 1400 : 650; af.Q.value = 0.5;
    ag.gain.value = bright ? 0.012 : 0.016;
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.06; lg.gain.value = ag.gain.value * 0.8; lfo.connect(lg); lg.connect(ag.gain); lfo.start(); e.track(lfo);
    air.connect(af); af.connect(ag); ag.connect(e.g);

    function playChord(t) {
      const ch = chords[idx++ % chords.length];
      ch.forEach((n, i) => padVoice(e.g, mtof(n), t + i * 0.14, chordDur + 1.5, {
        peak: i === 0 ? 0.05 : 0.03, cut: bright ? 1500 : 850, type: bright ? 'triangle' : 'triangle', a: 3.2, r: 4.5, detune: bright ? 5 : 7
      }));
      // a soft bass sine under the root
      padVoice(e.g, mtof(ch[0] - 12), t, chordDur + 1, { peak: 0.05, cut: 300, type: 'sine', detune: 2, a: 2.5, r: 3, p: 0 });
    }
    function playChime(t) {
      const oct = bright ? pick([72, 84]) : pick([72, 84, 84]);
      const note = oct + pick(penta) - (bright ? 0 : 0);
      chime(e.g, mtof(note), t, { peak: bright ? 0.06 : 0.045, decay: bright ? 4 : 5.5 });
      if (bright && Math.random() < 0.45) chime(e.g, mtof(note + pick([4, 7, 12])), t + rand(0.18, 0.4), { peak: 0.04, decay: 3.5 });
    }
    function sched() {
      if (!e.alive) return;
      const t = now();
      while (nextChord < t + 1.6) { playChord(nextChord); nextChord += chordDur; }
      while (nextChime < t + 1.6) {
        if (Math.random() < 0.8) playChime(nextChime);
        nextChime += bright ? rand(1.4, 3.6) : rand(2.8, 6.5);
      }
    }
    sched(); e.every(sched, 300);
    e.up(5);
    return e;
  }

  /* =========================================================
     DARK  (Richard)
     ========================================================= */
  function darkEngine(opts = {}) {
    const e = makeEngine(1);
    const bpm = 66, beat = 60 / bpm;
    let nextBeat = now() + 0.2;
    let nextBox = now() + (opts.fromDive ? 9 : 5);
    let nextSwell = now() + (opts.fromDive ? 16 : 11);
    let nextWhistle = now() + 7;
    let beatGain = opts.fromDive ? 0.55 : 0.3;

    // drone: D1 saws through a slowly breathing low-pass
    const dl = ctx.createBiquadFilter(), dg = ctx.createGain();
    dl.type = 'lowpass'; dl.frequency.value = 150; dl.Q.value = 2.2;
    dg.gain.value = 0.0001; fade(dg.gain, 0.26, opts.fromDive ? 0.5 : 1.4);
    [[36.71, -8], [36.71, 8], [55, 0], [73.42, 4]].forEach(([f, c], i) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c;
      const og = ctx.createGain(); og.gain.value = i < 2 ? 1 : 0.4; o.connect(og); og.connect(dl); o.start(); e.track(o);
    });
    const sub = ctx.createOscillator(), sg = ctx.createGain(); sub.type = 'sine'; sub.frequency.value = 36.71; sg.gain.value = 0.35; sub.connect(sg); sg.connect(dg); sub.start(); e.track(sub);
    dl.connect(dg); dg.connect(e.g);
    const lf = ctx.createOscillator(), lfg = ctx.createGain(); lf.frequency.value = 0.045; lfg.gain.value = 70; lf.connect(lfg); lfg.connect(dl.frequency); lf.start(); e.track(lf);

    // tension: D, Eb, A  (a minor second against a fifth), with tremolo
    const tp = ctx.createGain(), tf = ctx.createBiquadFilter();
    tf.type = 'lowpass'; tf.frequency.value = 760; tp.gain.value = 0.0001; fade(tp.gain, 0.075, 4);
    [146.83, 155.56, 220].forEach((f, i) => [-9, 9].forEach(c => {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = c + i * 3;
      o.connect(tf); o.start(); e.track(o);
    }));
    const trm = ctx.createOscillator(), trg = ctx.createGain(); trm.frequency.value = 0.28; trg.gain.value = 0.03; trm.connect(trg); trg.connect(tp.gain); trm.start(); e.track(trm);
    tf.connect(tp); tp.connect(e.g);

    // air / breath
    const br = noise(e.g, now(), 3600), bf = ctx.createBiquadFilter(), bg = ctx.createGain(); br.loop = true; e.track(br);
    bf.type = 'bandpass'; bf.frequency.value = 520; bf.Q.value = 0.7; bg.gain.value = 0.014;
    const bl = ctx.createOscillator(), blg = ctx.createGain(); bl.frequency.value = 0.09; blg.gain.value = 0.011; bl.connect(blg); blg.connect(bg.gain); bl.start(); e.track(bl);
    br.connect(bf); bf.connect(bg); bg.connect(e.g);

    // a music-box that has lost its tune
    const MOTIF = [74, 77, 81, 79, 77, 76, 74, 72];            // D5 F5 A5 G5 F5 E5 D5 C5
    function musicBox(t) {
      const start = (Math.random() * 3) | 0, len = 4 + ((Math.random() * 3) | 0);
      const flat = rand(0.1, 0.45);                             // each note a little more wrong
      for (let i = 0; i < len; i++) {
        const note = MOTIF[(start + i) % MOTIF.length];
        const f = mtof(note) * Math.pow(2, -(flat * i) / 12);
        const tt = t + i * rand(0.55, 0.85);
        const os = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
        os.type = 'sine'; o2.type = 'sine'; os.frequency.value = f; o2.frequency.value = f * 3.0;
        const g2 = ctx.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(g);
        g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.05, tt + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, tt + 2.2);
        os.connect(g); pan(g, e.g, rand(-0.7, 0.7)); os.start(tt); o2.start(tt); os.stop(tt + 2.4); o2.stop(tt + 2.4);
      }
    }
    // a high thin note that should not be there
    function whistle(t) {
      const o = ctx.createOscillator(), g = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain();
      o.type = 'sine'; o.frequency.value = pick([1174.7, 1244.5, 1568]); v.frequency.value = 4.6; vg.gain.value = 6; v.connect(vg); vg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.022, t + 3); g.gain.linearRampToValueAtTime(0.0001, t + 7);
      o.connect(g); pan(g, e.g, rand(-0.9, 0.9)); o.start(t); v.start(t); o.stop(t + 7.2); v.stop(t + 7.2);
    }
    // a long build into a dark chord, then it falls away
    function swell(t) {
      riser(e.g, t, 8, 0.12, 180, 3800);
      sawStack(e.g, t, [73.42, 110, 146.83, 174.61, 220], 8, { peak: 0.1, from: 200, to: 2400, a: 6, r: 5, glide: 1.0 });
      boom(e.g, t + 8, 0.55);
      beatGain = 0.35;
    }
    function distantHit(t) { thump(e.g, t, 0.35, 90, 34, 0.7); }

    function sched() {
      if (!e.alive) return;
      const t = now();
      while (nextBeat < t + 1.4) {
        heartbeat(e.g, nextBeat, beatGain);
        nextBeat += beat;
        beatGain += (opts.fromDive ? 0.5 : 0.34) > beatGain ? 0.0015 : 0;
      }
      if (nextBox < t + 1.2) { musicBox(nextBox); nextBox += rand(11, 20); }
      if (nextWhistle < t + 1.2) { whistle(nextWhistle); nextWhistle += rand(16, 28); }
      if (nextSwell < t + 1.2) { swell(nextSwell); nextSwell += rand(26, 36); }
    }
    sched(); e.every(sched, 300);
    e.up(opts.fromDive ? 1.2 : 3);
    return e;
  }

  /* =========================================================
     RICHARD SEQUENCES
     ========================================================= */
  const BUILD = 1.35;           // seconds from click until the screen goes black

  function dive() {
    if (!began) return Promise.resolve();
    const stopCalm = () => { if (engine) { engine.stop(0.9); engine = null; } };
    stopCalm();
    return Promise.resolve(ctx.state === 'running' ? 0 : ctx.resume()).then(() => {
      const t0 = now() + 0.05;
      const e = diveEngine = makeEngine(1); e.up(0.3);

      // heartbeat that speeds up as the page falls toward the card
      let tt = 0.15;
      while (tt < BUILD - 0.08) {
        const p = tt / BUILD;
        const bpm = 58 + (128 - 58) * Math.pow(p, 1.35);
        heartbeat(e.g, t0 + tt, 0.2 + 0.7 * p, 0.3 - 0.11 * p);
        tt += 60 / bpm;
      }
      // tension: filtered noise climbs, a saw stack glides up, the floor rumbles
      const rg = riser(e.g, t0, BUILD, 0.3, 180, 7500);
      const sg = sawStack(e.g, t0, [73.42, 110, 146.83], BUILD, { peak: 0.16, from: 260, to: 3400, a: BUILD * 0.9, r: 0.05, glide: 1.5 });
      const sub = ctx.createOscillator(), sgn = ctx.createGain();
      sub.type = 'sine'; sub.frequency.value = 36.71; sgn.gain.setValueAtTime(0.0001, t0); sgn.gain.exponentialRampToValueAtTime(0.5, t0 + BUILD); sgn.gain.setValueAtTime(0.0001, t0 + BUILD + 0.02);
      sub.connect(sgn); sgn.connect(e.g); sub.start(t0); sub.stop(t0 + BUILD + 0.1);
      // high whisper starts to appear
      const wh = ctx.createOscillator(), wg = ctx.createGain(); wh.type = 'sine'; wh.frequency.setValueAtTime(880, t0); wh.frequency.exponentialRampToValueAtTime(1760, t0 + BUILD);
      wg.gain.setValueAtTime(0.0001, t0); wg.gain.exponentialRampToValueAtTime(0.02, t0 + BUILD); wg.gain.setValueAtTime(0.0001, t0 + BUILD + 0.02);
      wh.connect(wg); wg.connect(e.g); wh.start(t0); wh.stop(t0 + BUILD + 0.1);
      e._rg = rg; e._sg = sg;
    });
  }

  function impact() {
    if (!began || !diveEngine) return;
    const e = diveEngine, t = now() + 0.02;
    // everything that was climbing is cut dead, then the hit lands in the silence
    try { e._rg.gain.cancelScheduledValues(t); e._rg.gain.setValueAtTime(0, t); } catch (_) {}
    try { e._sg.gain.cancelScheduledValues(t); e._sg.gain.setValueAtTime(0, t); } catch (_) {}
    boom(e.g, t + 0.06, 1.0);
    riser(e.g, t + 0.06, 0.01, 0.0001);
    // after the hit: the heart keeps going, slower, heavier
    let bt = t + 0.75;
    for (let i = 0; i < 4; i++) { heartbeat(e.g, bt, 0.9, 0.3); bt += 0.9; }
    // low drone returns
    sawStack(e.g, t + 0.3, [36.71, 73.42], 3.6, { peak: 0.13, from: 90, to: 260, a: 1.2, r: 1.5 });
    // and something thin and wrong above it
    const w = ctx.createOscillator(), wg = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain();
    w.type = 'sine'; w.frequency.value = 1244.5; v.frequency.value = 5; vg.gain.value = 7; v.connect(vg); vg.connect(w.frequency);
    wg.gain.setValueAtTime(0.0001, t + 0.8); wg.gain.linearRampToValueAtTime(0.03, t + 2.2); wg.gain.linearRampToValueAtTime(0.0001, t + 3.6);
    w.connect(wg); wg.connect(e.g); w.start(t + 0.8); v.start(t + 0.8); w.stop(t + 3.8); v.stop(t + 3.8);
    // the last second leans forward again, into the crossing
    riser(e.g, t + 2.0, 1.6, 0.16, 300, 3800);
    sawStack(e.g, t + 2.0, [146.83, 155.56], 1.6, { peak: 0.1, from: 260, to: 2200, a: 1.4, r: 0.1 });
  }

  function leave(ms = 140) {
    if (!began || !ctx) return;
    const t = now();
    out.gain.cancelScheduledValues(t);
    out.gain.setTargetAtTime(0, t, ms / 3000);
  }

  function slit() {
    if (!began) return;
    const t = now() + 0.02;
    riser(bus, t, 0.95, 0.14, 300, 5200);
    sawStack(bus, t, [73.42, 110, 146.83, 220], 0.95, { peak: 0.09, from: 220, to: 1800, a: 0.9, r: 0.05 });
  }

  function epic() {
    if (!began) return;
    const t = now() + 0.03;
    fade(out.gain, VOL, 0.1, t);
    boom(bus, t, 0.95);
    // brass-like Dm chord, wide, opening
    sawStack(bus, t, [73.42, 110, 146.83, 174.61, 220, 293.66], 4.2, { peak: 0.16, from: 380, to: 3600, a: 0.45, r: 5.5, detune: 11 });
    sawStack(bus, t + 0.05, [36.71], 5, { peak: 0.14, from: 100, to: 400, a: 0.2, r: 4 });
    // choir-ish sines above
    [293.66, 349.23, 440, 587.33].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; v.frequency.value = 5 + i * 0.3; vg.gain.value = f * 0.004; v.connect(vg); vg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + 1.6); g.gain.linearRampToValueAtTime(0.0001, t + 7);
      o.connect(g); pan(g, bus, [-0.5, -0.15, 0.2, 0.55][i]); o.start(t); v.start(t); o.stop(t + 7.2); v.stop(t + 7.2);
    });
    // heart under it all
    heartbeat(bus, t + 0.4, 0.55); heartbeat(bus, t + 1.5, 0.5);
  }

  /* =========================================================
     LIFECYCLE
     ========================================================= */
  function startMood() {
    if (engine) engine.stop(1);
    if (MOOD === 'dark') {
      engine = darkEngine({ fromDive: FROM_DIVE });
    } else {
      engine = calmEngine(MOOD === 'bright' ? 'bright' : 'calm');
    }
  }

  function begin() {
    if (began || !ctx || ctx.state !== 'running') return;
    began = true;
    mount();
    setState('on');
    fade(out.gain, VOL, 0.9);
    startMood();
  }

  function end() {
    began = false;
    if (engine) { engine.stop(1.6); engine = null; }
    if (diveEngine) { diveEngine.stop(0.5); diveEngine = null; }
    if (ctx) { fade(out.gain, 0, 0.5); setTimeout(() => { if (!began) try { ctx.suspend(); } catch (_) {} }, 2600); }
    setState('off');
  }

  function armGesture() {
    const evs = ['pointerdown', 'keydown', 'touchend'];
    const go = e => {
      if (e.target && e.target.closest && e.target.closest('.mx-sound')) return;
      if (pref.get() === 'off') { evs.forEach(n => document.removeEventListener(n, go, true)); return; }
      ensureCtx();
      const p = ctx.resume();
      if (p && p.then) p.then(() => { if (ctx.state === 'running') { evs.forEach(n => document.removeEventListener(n, go, true)); begin(); } });
    };
    evs.forEach(n => document.addEventListener(n, go, true));
  }

  function init() {
    mount();
    if (!AC) { btn.style.display = 'none'; return; }
    if (pref.get() === 'off') { setState('off'); return; }
    ensureCtx();
    ctx.onstatechange = () => { if (ctx.state === 'running' && pref.get() !== 'off') begin(); };
    try { ctx.resume(); } catch (e) {}
    setTimeout(() => {
      decided = true;
      if (ctx.state === 'running') begin();
      else { setState('wait'); armGesture(); }
    }, 120);
  }

  btn.addEventListener('click', () => {
    if (began) { pref.set('off'); end(); return; }
    pref.set('on');
    ensureCtx();
    ctx.onstatechange = () => { if (ctx.state === 'running' && pref.get() !== 'off') begin(); };
    const p = ctx.resume();
    if (p && p.then) p.then(() => begin()); else begin();
  });

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !began) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  /* ---------- public surface ---------- */
  window.MXMusic = {
    state: () => (pref.get() === 'off' ? 'off' : began ? 'on' : decided ? 'waiting' : 'pending'),
    enabled: () => pref.get() !== 'off',
    unlock() { if (pref.get() === 'off') return; ensureCtx(); const p = ctx.resume(); if (p && p.then) p.then(begin); },
    dive, impact, leave, slit, epic,
    debug() {
      if (!analyser) return null;
      const d = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(d);
      let pk = 0, sum = 0; for (const v of d) { pk = Math.max(pk, Math.abs(v)); sum += v * v; }
      return { peak: +pk.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), state: ctx.state, began };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
