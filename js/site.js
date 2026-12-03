/* Shared: header, mobile menu, scroll reveal, year */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* hero entrance waits for the page-transition overlay to lift */
  let arriving = root.classList.contains('mx-pending');
  setTimeout(() => root.classList.add('h-ready'), arriving ? 800 : 120);

  const header = $('#sHeader');
  if (header) {
    const on = () => header.classList.toggle('scrolled', scrollY > 30);
    addEventListener('scroll', on, { passive: true }); on();
  }

  const menu = $('#sMenu'), nav = $('#sNav');
  if (menu && nav) {
    const set = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open)); };
    menu.addEventListener('click', () => set(menu.getAttribute('aria-expanded') !== 'true'));
    $$('a', nav).forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  /* crystal shine: sweep + pointer highlight + glints on crystal surfaces */
  const SHINY = '.stage, .choice.fiction, .division.xseries, .division.electronics, .division.richard-none, .hero, .publish';
  $$(SHINY).forEach((el, k) => {
    if (el.matches('.hero, .publish') && el.closest('[data-no-shine]')) return;
    el.classList.add('shine');
    const sheen = document.createElement('span'); sheen.className = 'sheen'; sheen.style.setProperty('--sd', (k * 1.3) + 's');
    const spec = document.createElement('span'); spec.className = 'spec';
    const gl = document.createElement('span'); gl.className = 'glints';
    const n = el.matches('.hero, .publish') ? 9 : el.matches('.stage') ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const g = document.createElement('i'); g.className = 'glint';
      g.style.cssText = `--x:${(6 + Math.random() * 88).toFixed(1)}%;--y:${(6 + Math.random() * 88).toFixed(1)}%;--s:${(10 + Math.random() * 14).toFixed(0)}px;--t:${(4 + Math.random() * 5).toFixed(1)}s;--d:${(-Math.random() * 8).toFixed(1)}s`;
      gl.appendChild(g);
    }
    el.append(sheen, spec, gl);
    if (matchMedia('(pointer: fine)').matches) {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        spec.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        spec.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    }
  });

  const items = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); obs.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(n => io.observe(n));
  } else items.forEach(n => n.classList.add('in'));
})();
