/* =========================================================
   RICHARD — THE DARK WORLD (page interactions)
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const mobileLayout = () => matchMedia('(max-width: 900px)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- header + progress + parallax + scene stacking ---------- */
  const header = $('#rHeader');
  const bar = $('.rw-progress i');
  const portrait = $('#heroPortrait');
  const scenes = $$('[data-scene]');
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    if (header) header.classList.toggle('solid', y > 40);
    if (bar) {
      const max = document.documentElement.scrollHeight - vh;
      bar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    }
    if (portrait && !reduce && y < vh * 1.2) portrait.style.setProperty('--py', (y * 0.16).toFixed(1) + 'px');

    if (!reduce && !mobileLayout()) {
      scenes.forEach((s, i) => {
        const next = scenes[i + 1];
        const p = next ? clamp(1 - next.getBoundingClientRect().top / vh, 0, 1) : 0;
        s.style.setProperty('--p', p.toFixed(3));
      });
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- reveal on scroll ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        obs.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    $$('.rv, .ecg').forEach(n => io.observe(n));

    const sceneIO = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) en.target.classList.add('seen'); });
    }, { threshold: 0.45 });
    scenes.forEach(s => sceneIO.observe(s));
  } else {
    $$('.rv, .ecg').forEach(n => n.classList.add('in'));
    scenes.forEach(s => s.classList.add('seen'));
  }

  /* ---------- hero flashlight (reveals the face where you point) ---------- */
  const hero = $('.r-hero');
  let heroVisible = true, lastPointer = -1e9, px = 0, py = 0;

  if (hero && portrait && !reduce) {
    new IntersectionObserver(e => { heroVisible = e[0].isIntersecting; }, { threshold: 0 }).observe(hero);

    if (finePointer) {
      hero.addEventListener('pointermove', e => {
        const r = portrait.getBoundingClientRect();
        px = e.clientX - r.left; py = e.clientY - r.top;
        lastPointer = performance.now();
        portrait.style.setProperty('--mx', px + 'px');
        portrait.style.setProperty('--my', py + 'px');
      }, { passive: true });
    }

    // when nobody is steering the light, it drifts on its own, like it is searching
    (function drift(now) {
      if (heroVisible && now - lastPointer > 1800) {
        const r = portrait.getBoundingClientRect();
        const t = now / 1000;
        const x = r.width * (0.52 + Math.sin(t * 0.45) * 0.2);
        const y = r.height * (0.36 + Math.sin(t * 0.7 + 1.2) * 0.1);
        portrait.style.setProperty('--mx', x.toFixed(0) + 'px');
        portrait.style.setProperty('--my', y.toFixed(0) + 'px');
      }
      requestAnimationFrame(drift);
    })(performance.now());
  }

  /* ---------- book cover tilt ---------- */
  const tilt = $('#coverTilt');
  if (tilt && finePointer && !reduce) {
    const img = $('img', tilt);
    tilt.addEventListener('pointermove', e => {
      const r = tilt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      img.style.setProperty('--ry', (x * 18).toFixed(1) + 'deg');
      img.style.setProperty('--rx', (-y * 18).toFixed(1) + 'deg');
    });
    tilt.addEventListener('pointerleave', () => {
      img.style.setProperty('--ry', '0deg'); img.style.setProperty('--rx', '0deg');
    });
  }

  /* ---------- unease: glitches, twitches, lights that dip ---------- */
  if (!reduce) {
    const glitches = $$('.glitch');
    const pulseGlitch = () => {
      const g = glitches[(Math.random() * glitches.length) | 0];
      if (g) {
        g.classList.add('on');
        setTimeout(() => g.classList.remove('on'), 520);
      }
      setTimeout(pulseGlitch, 3200 + Math.random() * 4200);
    };
    setTimeout(pulseGlitch, 3800);
    glitches.forEach(g => g.addEventListener('pointerenter', () => {
      g.classList.add('on'); setTimeout(() => g.classList.remove('on'), 520);
    }));

    const monster = $('#monster');
    if (monster) {
      const twitch = () => {
        monster.classList.add('shake');
        setTimeout(() => monster.classList.remove('shake'), 380);
        setTimeout(twitch, 4000 + Math.random() * 5000);
      };
      setTimeout(twitch, 5000);
    }

    const flicker = () => {
      const b = document.body;
      b.classList.add('rw-flicker');
      setTimeout(() => b.classList.remove('rw-flicker'), 70);
      setTimeout(() => b.classList.add('rw-flicker'), 150);
      setTimeout(() => b.classList.remove('rw-flicker'), 200);
      setTimeout(flicker, 7000 + Math.random() * 9000);
    };
    setTimeout(flicker, 9000);
  }

  /* ---------- the missing hours: redactions ---------- */
  $$('.redact').forEach(r => {
    const toggle = () => {
      const open = r.classList.toggle('open');
      r.setAttribute('aria-pressed', String(open));
    };
    r.addEventListener('click', toggle);
    r.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  /* ---------- poster lightbox ---------- */
  const lb = $('#lb'), lbImg = $('#lbImg');
  const posters = $$('[data-full]');
  let idx = 0, opener = null;

  function show(i) {
    idx = (i + posters.length) % posters.length;
    lbImg.src = posters[idx].dataset.full;
    lbImg.alt = posters[idx].dataset.alt || '';
    lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
  }
  function open(i, from) {
    opener = from || null;
    show(i);
    lb.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    $('#lbClose').focus();
  }
  function close() {
    lb.classList.remove('open');
    document.documentElement.style.overflow = '';
    if (opener) opener.focus();
  }

  posters.forEach((b, i) => b.addEventListener('click', () => open(i, b)));
  $$('[data-open]').forEach(b => b.addEventListener('click', () => open(+b.dataset.open, b)));
  $('#lbClose').addEventListener('click', close);
  $('#lbPrev').addEventListener('click', e => { e.stopPropagation(); show(idx - 1); });
  $('#lbNext').addEventListener('click', e => { e.stopPropagation(); show(idx + 1); });
  lb.addEventListener('click', e => { if (e.target === lb || e.target === lbImg) close(); });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
})();
