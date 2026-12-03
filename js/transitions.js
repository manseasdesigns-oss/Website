/* =========================================================
   MANSEAS — PAGE TRANSITIONS
   Loaded on every page (deferred).
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onRichard = root.dataset.mxTheme === 'dark';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { sessionStorage.removeItem(k); } catch (e) {} }
  };

  const make = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html) n.innerHTML = html;
    return n;
  };

  /* ---------- little helpers ---------- */
  const GLYPHS = '█▓▒░#%&/\\<>[]{}';
  function scramble(node, text, ms = 900) {
    return new Promise(resolve => {
      const start = performance.now();
      (function tick(now) {
        const p = Math.min(1, (now - start) / ms);
        const fixed = Math.floor(p * text.length);
        let out = text.slice(0, fixed);
        for (let i = fixed; i < text.length; i++) {
          out += text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        node.textContent = out;
        if (p < 1) requestAnimationFrame(tick); else resolve();
      })(start);
    });
  }

  async function typeInto(node, text, speed = 46) {
    node.textContent = '';
    for (const ch of text) { node.textContent += ch; await wait(speed); }
    node.classList.add('done');
  }

  const M = () => window.MXMusic || { state: () => 'off', dive() {}, impact() {}, leave() {}, slit() {}, epic() {}, unlock() {} };

  /* =========================================================
     ENTRY (runs on the page we just arrived at)
     ========================================================= */
  const flag = store.get('mx');

  async function enterStrips() {
    const color = store.get('mxc') || '';
    const label = store.get('mxl') || '';
    const o = make('div', 'mx-strips start' + (color === 'dark' ? ' dark' : color === 'light' ? ' light' : ''));
    o.innerHTML = '<i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i><i style="--i:3"></i><i style="--i:4"></i><i style="--i:5"></i><div class="mx-label"></div>';
    o.querySelector('.mx-label').textContent = label;
    document.body.append(o);
    root.classList.remove('mx-pending');
    root.style.background = '';
    await frame();
    o.classList.remove('start');
    o.classList.add('off');
    await wait(1000);
    o.remove();
  }

  async function enterRichard() {
    const fromDive = flag === 'richard';
    const o = make('div', 'rx-arrive' + (fromDive ? '' : ' quick'));
    o.innerHTML = '<div class="rx-eye"></div><div class="rx-lid top"></div><div class="rx-lid bottom"></div>' +
      '<div class="rx-ring"></div><div class="rx-text"><p class="rx-line"></p></div>';
    document.body.append(o);
    root.classList.remove('mx-pending');
    root.style.background = '';

    const line = o.querySelector('.rx-line');
    const ring = o.querySelector('.rx-ring');
    const eye = o.querySelector('.rx-eye');
    let skipped = false;

    const finish = async () => {
      root.classList.add('rw-awake');
      o.classList.add('gone');
      await wait(600);
      o.remove();
    };

    const skip = () => { if (skipped) return; skipped = true; finish(); };
    let needSound = false;
    let hint = null;
    o.addEventListener('pointerdown', () => {
      if (needSound) { needSound = false; if (hint) hint.remove(); M().unlock(); return; }
      skip();
    });
    o.style.pointerEvents = 'auto';
    addEventListener('keydown', skip, { once: true });

    if (reduce) { await wait(200); return finish(); }

    if (fromDive) {
      // same words the fiction page ended on, so the join is invisible
      line.textContent = 'Some doors should stay closed.';
      line.classList.add('done');
      await wait(550);
      if (skipped) return;
      if (M().state() === 'waiting') { needSound = true; hint = make('p', 'rx-hint', 'Click anywhere for sound'); o.appendChild(hint); }
      line.classList.remove('done');
      line.classList.add('red');
      await scramble(line, 'WELCOME TO THE WORLD OF RICHARD', 900);
      if (skipped) return;
      ring.classList.add('beat');
      await wait(420);
      if (skipped) return;
      ring.classList.remove('beat'); void ring.offsetWidth; ring.classList.add('beat');
      await wait(700);
    } else {
      line.classList.add('red');
      await scramble(line, 'RICHARD', 500);
      await wait(250);
    }
    if (skipped) return;

    o.classList.add('slit');            // eyelids part just enough to leak red light
    M().slit();
    await wait(fromDive ? 850 : 450);
    if (skipped) return;
    root.classList.add('rw-awake');     // hero starts to wake up behind the lids
    M().epic();
    o.classList.add('open');
    eye.classList.add('fade');
    await wait(1500);
    if (!skipped) { skipped = true; o.remove(); }
  }

  async function enterExpand() {
    const kind = store.get('mxk') || 'fiction';
    const o = make('div', 'mx-expand full logo-on ' + kind);
    o.innerHTML = '<img class="mx-logo" alt="" src="assets/images/logo-' + (kind === 'fiction' ? 'white' : 'emerald') + '.png">';
    document.body.append(o);
    root.classList.remove('mx-pending');
    root.style.background = '';
    await frame();
    await wait(500);
    o.classList.remove('logo-on');
    await wait(300);
    o.classList.add('lift');
    await wait(1150);
    o.remove();
  }

  /* =========================================================
     EXIT: normal pages → strip wipe
     ========================================================= */
  const LABELS = { 'index.html': 'MANSEAS', 'fiction.html': 'FICTION', 'non-fiction.html': 'NON-FICTION', 'richard.html': 'RICHARD' };
  const nameOf = u => (u.pathname.split('/').pop() || 'index.html');

  let busy = false;

  async function leaveStrips(url, label) {
    busy = true;
    const dark = onRichard, light = !dark && root.dataset.theme === 'light';
    const o = make('div', 'mx-strips' + (dark ? ' dark' : light ? ' light' : ''));
    o.innerHTML = '<i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i><i style="--i:3"></i><i style="--i:4"></i><i style="--i:5"></i><div class="mx-label"></div>';
    o.querySelector('.mx-label').textContent = label;
    document.body.append(o);
    store.set('mx', 'strips'); store.set('mxc', dark ? 'dark' : light ? 'light' : ''); store.set('mxl', label);
    M().leave(700);
    await frame();
    o.classList.add('on');
    await wait(reduce ? 0 : 900);
    location.href = url;
  }

  /* =========================================================
     EXIT: landing card → grows to fill the screen in the next page's theme
     ========================================================= */
  async function expand(url, card, kind) {
    busy = true;
    const r = card.getBoundingClientRect();
    const rad = getComputedStyle(card).borderRadius || '0px';
    store.set('mx', 'expand'); store.set('mxk', kind); store.set('mxc', kind);
    const o = make('div', 'mx-expand ' + kind);
    o.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${rad}`;
    o.innerHTML = '<img class="mx-logo" alt="" src="assets/images/logo-' + (kind === 'fiction' ? 'white' : 'emerald') + '.png">';
    document.body.append(o);
    root.classList.add('mx-leaving');
    const anim = o.animate([
      { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: rad },
      { left: '0px', top: '0px', width: '100vw', height: '100vh', borderRadius: '0px' }
    ], { duration: 950, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' });
    M().leave(900);
    try { await anim.finished; } catch (e) {}
    o.classList.add('logo-on');
    await wait(800);
    location.href = url;
  }

  /* =========================================================
     EXIT: fiction → Richard (the dramatic dive)
     ========================================================= */
  async function dive(url, card) {
    busy = true;
    const vw = innerWidth, vh = innerHeight;
    const r = card.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;

    store.set('mx', 'richard');
    M().dive();                      // heartbeat + build-up start with the click

    const o = make('div', 'rx-overlay');
    o.innerHTML = '<div class="rx-iris"></div><div class="rx-red"></div><div class="rx-text"><p class="rx-line"></p></div>';
    document.body.append(o);
    const iris = o.querySelector('.rx-iris');
    const red = o.querySelector('.rx-red');
    const line = o.querySelector('.rx-line');
    iris.style.setProperty('--cx', cx + 'px');
    iris.style.setProperty('--cy', cy + 'px');
    red.style.background = `radial-gradient(circle at ${cx}px ${cy}px,#d4112077 0,#d4112018 38%,transparent 70%)`;

    // 1) the page falls toward the card and loses its colour
    const main = document.querySelector('main');
    if (main) {
      const m = main.getBoundingClientRect();
      main.style.transformOrigin = `${cx - m.left}px ${cy - m.top}px`;
    }
    root.classList.add('rx-diving');
    await frame();

    // 2) the iris closes on the card
    const R0 = Math.hypot(vw, vh) + 10, R1 = -150, DUR = 1350, DELAY = 250;
    const t0 = performance.now() + DELAY;
    const ease = p => p * p * (3 - 2 * p) * 0.25 + p * p * p * 0.75;
    (function tick(now) {
      const p = Math.min(1, Math.max(0, (now - t0) / DUR));
      iris.style.setProperty('--r', (R0 + (R1 - R0) * ease(p)).toFixed(1) + 'px');
      if (p < 1) requestAnimationFrame(tick);
    })(t0 - DELAY);

    await wait(DELAY + DUR - 250);

    // 3) heartbeat: lub-dub
    M().impact();
    red.classList.add('beat');
    o.classList.add('rx-shake');
    await wait(260);
    red.classList.remove('beat'); void red.offsetWidth; red.classList.add('beat2');
    await wait(500);

    // 4) one line in the dark, then we cross over
    await typeInto(line, 'Some doors should stay closed.', 42);
    await wait(380);
    M().leave(160);
    await wait(170);
    location.href = url;
  }

  /* =========================================================
     LINK INTERCEPTION
     ========================================================= */
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || busy) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;

    let u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.protocol !== location.protocol) return;                       // mailto:, tel:, https: from file:
    if (u.protocol !== 'file:' && u.origin !== location.origin) return;
    if (u.pathname === location.pathname) return;                       // same page / #anchor
    const name = nameOf(u);
    if (!LABELS[name]) return;                                          // only our own pages

    e.preventDefault();
    if (reduce) { location.href = u.href; return; }

    const kind = a.dataset.mxExpand;
    if (name === 'richard.html' && !onRichard) {
      dive(u.href, a.closest('.division') || a);
    } else if (kind && !onRichard) {
      expand(u.href, a.closest('.division') || a, kind);
    } else {
      leaveStrips(u.href, LABELS[name]);
    }
  });

  /* ---------- back/forward cache: never show a frozen overlay ---------- */
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    busy = false;
    root.classList.remove('rx-diving', 'mx-pending', 'mx-leaving');
    document.querySelectorAll('.mx-strips,.rx-overlay,.rx-arrive,.mx-expand').forEach(n => n.remove());
    const main = document.querySelector('main');
    if (main) { main.style.transformOrigin = ''; }
  });

  /* =========================================================
     SCROLL REVEAL for the non-Richard pages
     ========================================================= */
  function initReveals() {
    if (reduce || !('IntersectionObserver' in window) || document.querySelector('.rv')) return;
    const sel = 'main section > *, .division, .section-label, footer > *';
    const items = [...document.querySelectorAll(sel)].filter(n => !n.closest('.rx-overlay'));
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const n = en.target;
        n.classList.add('mx-in');
        io.unobserve(n);
        setTimeout(() => n.classList.remove('mx-reveal', 'mx-in'), 1500); // hand hover transforms back to the page CSS
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    let order = 0;
    items.forEach(n => {
      if (seen.has(n)) return; seen.add(n);
      n.classList.add('mx-reveal');
      n.style.setProperty('--d', Math.min(order++, 6) * 90 + 'ms');
      io.observe(n);
    });
  }

  /* ---------- go ---------- */
  function boot() {
    if (onRichard) {
      enterRichard();
    } else if (flag === 'expand') {
      enterExpand();
      setTimeout(initReveals, 400);
    } else if (flag === 'strips' || flag === 'richard') {
      // arriving at a non-Richard page from anywhere
      enterStrips();
      setTimeout(initReveals, 250);
    } else {
      root.classList.remove('mx-pending');
      initReveals();
    }
    store.del('mx'); store.del('mxc'); store.del('mxl'); store.del('mxk');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
