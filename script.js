(() => {
  const $ = id => document.getElementById(id);
  const intro = $('intro'), letter = $('letter'), envelope = $('envelope');
  const mini = $('miniCard'), card = $('card'), viewer = $('viewer');
  const again = $('again'), hint = $('zoomHint');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const MAX = 4, READ = 2.3;

  let busy = false, run = 0, timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  /* ---------- opening ---------- */
  async function open() {
    if (busy) return;
    busy = true;
    const id = ++run;
    try { await card.decode(); } catch (e) { /* show it anyway */ }
    if (id !== run) return;
    if (reduced.matches) return showLetter(false);

    intro.classList.add('opening');                 // ribbon unties
    later(650,  () => intro.classList.add('opened'));  // flap lifts
    later(1800, () => intro.classList.add('rising'));  // card slides out
    later(3250, () => showLetter(true));
  }

  function showLetter(animate) {
    letter.hidden = false;
    reset();
    if (!animate || !card.animate) {
      intro.hidden = true;
      viewer.focus({ preventScroll: true });
      return;
    }
    // Grow the letter from exactly where the small card is sitting
    const from = mini.getBoundingClientRect();
    const to = card.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    mini.style.visibility = 'hidden';
    letter.classList.add('arriving');
    intro.classList.add('leaving');                 // envelope fades
    const id = run;
    card.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})` },
       { transform: 'translate(0, 0) scale(1)' }],
      { duration: 1300, easing: 'cubic-bezier(.45,0,.2,1)' }
    ).onfinish = () => {
      if (id !== run) return;
      intro.hidden = true;
      letter.classList.remove('arriving');
      viewer.focus({ preventScroll: true });
    };
  }

  function close() {
    run++;
    timers.forEach(clearTimeout); timers = [];
    letter.hidden = true;
    intro.classList.add('instant');
    intro.classList.remove('opening', 'opened', 'rising', 'leaving');
    mini.style.visibility = '';
    intro.hidden = false;
    void intro.offsetWidth;
    intro.classList.remove('instant');
    busy = false;
    envelope.focus({ preventScroll: true });
  }

  envelope.addEventListener('click', open);
  again.addEventListener('click', close);

  /* ---------- zoom and pan ---------- */
  let s = 1, x = 0, y = 0;
  const points = new Map();
  let start = null, moved = false;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const centre = () => {
    const r = viewer.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  function apply(smooth) {
    // keep the letter from being dragged out of view
    const limX = Math.max(0, (card.offsetWidth * s - viewer.clientWidth) / 2);
    const limY = Math.max(0, (card.offsetHeight * s - viewer.clientHeight) / 2);
    x = clamp(x, -limX, limX);
    y = clamp(y, -limY, limY);
    card.classList.toggle('smooth', !!smooth);
    card.style.transform = s === 1 ? '' : `translate(${x}px, ${y}px) scale(${s})`;
    viewer.classList.toggle('zoomed', s > 1);
    hint.textContent = s > 1 ? 'Drag to move, tap to fit' : 'Tap the letter to read closer';
  }

  function zoomTo(next, px, py, smooth) {
    next = clamp(next, 1, MAX);
    const c = centre();
    const ox = px === undefined ? 0 : px - c.x;
    const oy = py === undefined ? 0 : py - c.y;
    x = ox - (ox - x) * (next / s);
    y = oy - (oy - y) * (next / s);
    s = next;
    apply(smooth);
  }

  function reset() { s = 1; x = 0; y = 0; apply(false); }

  function snapshot() {
    const p = [...points.values()];
    const mid = p.length > 1
      ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }
      : p[0];
    const dist = p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0;
    return { mid, dist };
  }

  viewer.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    viewer.setPointerCapture(e.pointerId);
    if (!points.size) moved = false;
    points.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
    if (points.size > 1) moved = true;
    start = snapshot();
  });

  viewer.addEventListener('pointermove', e => {
    const p = points.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(p.x - p.x0, p.y - p.y0) > 8) moved = true;
    if (!moved) return;
    const now = snapshot();
    if (now.dist && start.dist) zoomTo(s * now.dist / start.dist, now.mid.x, now.mid.y);
    x += now.mid.x - start.mid.x;
    y += now.mid.y - start.mid.y;
    apply(false);
    start = now;
  });

  function lift(e, cancelled) {
    if (!points.delete(e.pointerId)) return;
    if (points.size) { start = snapshot(); return; }
    if (!moved && !cancelled) zoomTo(s > 1 ? 1 : READ, e.clientX, e.clientY, true);
  }
  viewer.addEventListener('pointerup', e => lift(e, false));
  viewer.addEventListener('pointercancel', e => lift(e, true));

  viewer.addEventListener('wheel', e => {
    e.preventDefault();
    zoomTo(s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY);
  }, { passive: false });

  viewer.addEventListener('keydown', e => {
    const step = 60;
    const keys = {
      Enter: () => zoomTo(s > 1 ? 1 : READ, undefined, undefined, true),
      ' ': () => keys.Enter(),
      '+': () => zoomTo(s * 1.3), '=': () => zoomTo(s * 1.3),
      '-': () => zoomTo(s / 1.3),
      Escape: reset,
      ArrowLeft: () => { x += step; apply(); },
      ArrowRight: () => { x -= step; apply(); },
      ArrowUp: () => { y += step; apply(); },
      ArrowDown: () => { y -= step; apply(); }
    };
    if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
  });

  addEventListener('resize', () => { if (!letter.hidden) reset(); });
})();
