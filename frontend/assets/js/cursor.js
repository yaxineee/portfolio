/**
 * cursor.js - YAXIS custom cursor.
 * Three styles: "ring" (dot + trailing ring), "blob" (lime blend circle),
 * "glow" (dot + soft lime spotlight). Pick one with CURSOR_STYLE, or
 * preview with ?cursor=ring|blob|glow. The picker is temporary: set
 * SHOW_PICKER to false once a style is chosen.
 */
(function () {
  'use strict';

  const CURSOR_STYLE = 'glow';
  const SHOW_PICKER = false;
  const STYLES = ['ring', 'blob', 'glow'];

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!finePointer || prefersReduced) return;

  const root = document.documentElement;

  function pickStyle() {
    const param = new URLSearchParams(location.search).get('cursor');
    if (STYLES.includes(param)) return param;
    if (SHOW_PICKER) {
      try {
        const saved = localStorage.getItem('yaxis-cursor');
        if (STYLES.includes(saved)) return saved;
      } catch (e) {}
    }
    return CURSOR_STYLE;
  }

  const dot = document.createElement('div');
  const follower = document.createElement('div');
  dot.className = 'cursor-dot';
  follower.className = 'cursor-follower';
  dot.setAttribute('aria-hidden', 'true');
  follower.setAttribute('aria-hidden', 'true');
  document.body.append(follower, dot);

  function setStyle(name) {
    root.dataset.cursor = name;
    document.querySelectorAll('.cursor-picker button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.style === name));
    });
  }

  setStyle(pickStyle());
  root.classList.add('has-cursor');

  let mx = -100;
  let my = -100;
  let fx = mx;
  let fy = my;

  window.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0) translate(-50%,-50%)';
    root.classList.add('cursor-visible');
  }, { passive: true });

  document.addEventListener('mouseleave', () => root.classList.remove('cursor-visible'));

  (function loop() {
    const lag = root.dataset.cursor === 'glow' ? 0.08 : 0.16;
    fx += (mx - fx) * lag;
    fy += (my - fy) * lag;
    follower.style.transform = 'translate3d(' + fx + 'px,' + fy + 'px,0) translate(-50%,-50%)';
    requestAnimationFrame(loop);
  })();

  const hoverSel = 'a, button, [role="button"], input, textarea, select, label';
  document.addEventListener('mouseover', (e) => {
    const t = e.target;
    root.classList.toggle('cursor-hover', !!t.closest(hoverSel));
    root.classList.toggle('cursor-drag', !!t.closest('[data-showcase-scroller]') && !t.closest('.project-scene-cta'));
  });

  window.addEventListener('mousedown', () => root.classList.add('cursor-down'));
  window.addEventListener('mouseup', () => root.classList.remove('cursor-down'));

  /* Temporary picker - bottom corner, lets the owner compare styles live */
  if (SHOW_PICKER) {
    const picker = document.createElement('div');
    picker.className = 'cursor-picker';
    picker.innerHTML = '<span>Cursor</span>' + STYLES.map((s, i) =>
      '<button type="button" data-style="' + s + '">' + (i + 1) + '. ' + s + '</button>'
    ).join('');
    document.body.append(picker);
    picker.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      setStyle(b.dataset.style);
      try { localStorage.setItem('yaxis-cursor', b.dataset.style); } catch (err) {}
    });
    setStyle(root.dataset.cursor);
  }
})();
