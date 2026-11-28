/**
 * grid.js - YAXIS site grid "electrons".
 * Small glowing pulses travel along the lines of the fixed .site-grid,
 * occasionally turning at an intersection. Colour follows --accent so it
 * works in both themes. Disabled for reduced motion; pauses when hidden.
 */
(function () {
  'use strict';

  const CELL = 48;          // must match --grid-cell in sections.css
  const COUNT_PER_MPX = 10; // electrons per million screen pixels
  const SPEED = 1.1;        // px per frame at 60fps
  const TRAIL = 120;        // trail length in px

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'site-grid-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const grid = document.createElement('div');
  grid.className = 'site-grid';
  grid.setAttribute('aria-hidden', 'true');
  document.body.prepend(grid, canvas);

  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = 1;
  let electrons = [];
  let color = '200, 255, 0';

  function readColor() {
    // Resolve --accent to rgb via a throwaway element (handles hex and named colours)
    const probe = document.createElement('span');
    probe.style.color = getComputedStyle(document.documentElement).getPropertyValue('--accent');
    document.body.append(probe);
    const m = getComputedStyle(probe).color.match(/\d+/g);
    probe.remove();
    if (m) color = m.slice(0, 3).join(', ');
  }

  function spawn() {
    const horizontal = Math.random() < 0.5;
    const cols = Math.ceil(w / CELL);
    const rows = Math.ceil(h / CELL);
    const dir = Math.random() < 0.5 ? 1 : -1;
    return {
      x: horizontal ? (dir > 0 ? -TRAIL : w + TRAIL) : Math.floor(Math.random() * cols) * CELL,
      y: horizontal ? Math.floor(Math.random() * rows) * CELL : (dir > 0 ? -TRAIL : h + TRAIL),
      dx: horizontal ? dir : 0,
      dy: horizontal ? 0 : dir,
      speed: SPEED * (0.6 + Math.random() * 0.8),
      path: [],
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(6, Math.round((w * h / 1e6) * COUNT_PER_MPX));
    electrons = Array.from({ length: count }, () => {
      const e = spawn();
      // Scatter the first batch across the screen so it doesn't start empty
      if (e.dx) e.x = Math.random() * w; else e.y = Math.random() * h;
      return e;
    });
  }

  function step(e) {
    const prevX = e.x;
    const prevY = e.y;
    e.x += e.dx * e.speed;
    e.y += e.dy * e.speed;

    // Crossed an intersection? Sometimes turn 90 degrees onto the other line.
    const crossed = e.dx
      ? Math.floor(prevX / CELL) !== Math.floor(e.x / CELL)
      : Math.floor(prevY / CELL) !== Math.floor(e.y / CELL);
    if (crossed && Math.random() < 0.18) {
      if (e.dx) {
        e.x = Math.round(e.x / CELL) * CELL;
        e.dy = Math.random() < 0.5 ? 1 : -1;
        e.dx = 0;
      } else {
        e.y = Math.round(e.y / CELL) * CELL;
        e.dx = Math.random() < 0.5 ? 1 : -1;
        e.dy = 0;
      }
    }

    e.path.push(e.x, e.y);
    // Keep only as many points as the trail needs
    const maxPoints = Math.ceil(TRAIL / e.speed) * 2;
    if (e.path.length > maxPoints) e.path.splice(0, e.path.length - maxPoints);

    const out = e.x < -TRAIL * 2 || e.x > w + TRAIL * 2 || e.y < -TRAIL * 2 || e.y > h + TRAIL * 2;
    return out ? spawn() : e;
  }

  function draw(e) {
    const p = e.path;
    const n = p.length / 2;
    if (n < 2) return;
    ctx.lineCap = 'round';
    for (let i = 1; i < n; i++) {
      const a = i / n;
      ctx.strokeStyle = 'rgba(' + color + ', ' + (a * 0.55).toFixed(3) + ')';
      ctx.lineWidth = 1 + a;
      ctx.beginPath();
      ctx.moveTo(p[(i - 1) * 2], p[(i - 1) * 2 + 1]);
      ctx.lineTo(p[i * 2], p[i * 2 + 1]);
      ctx.stroke();
    }
    // Bright head with a soft halo
    ctx.fillStyle = 'rgba(' + color + ', 0.18)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(' + color + ', 0.95)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  let running = true;
  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    electrons = electrons.map(step);
    electrons.forEach(draw);
    requestAnimationFrame(frame);
  }

  readColor();
  resize();
  requestAnimationFrame(frame);

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(frame);
  });

  // Re-read the accent when the theme toggle flips data-theme
  new MutationObserver(readColor).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
})();
