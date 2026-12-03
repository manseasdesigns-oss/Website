/* Landing page extras: blue-compound bubbles, cover tilt, Explore reveal */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* bubbles rising behind the book (the blue compound) */
  const bubbles = $('#bubbles');
  if (bubbles && !reduce) {
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('span');
      const s = 4 + Math.random() * 12;
      b.className = 'bub';
      b.style.cssText = `left:${(8 + Math.random() * 84).toFixed(1)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;` +
        `--t:${(8 + Math.random() * 8).toFixed(1)}s;--dl:${(-Math.random() * 14).toFixed(1)}s;--dx:${(Math.random() * 60 - 30).toFixed(0)}px`;
      bubbles.appendChild(b);
    }
  }

  /* cover tilt */
  const stage = $('#stage'), book = $('#book');
  if (stage && book && !reduce && matchMedia('(pointer: fine)').matches) {
    const img = $('img', book);
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      img.style.setProperty('--ry', (x * 20).toFixed(1) + 'deg');
      img.style.setProperty('--rx', (-y * 20).toFixed(1) + 'deg');
    });
    stage.addEventListener('pointerleave', () => { img.style.setProperty('--ry', '0deg'); img.style.setProperty('--rx', '0deg'); });
  }

})();
