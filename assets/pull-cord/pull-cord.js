/* Pull-cord day/night switch, shared by the portfolio and the Bangla blog.
   One theme, one storage key, both parts of the site stay in sync.
   The cord hangs from the top of its zone. The knob can be dragged freely
   in any direction inside the zone; pull it far enough in any direction,
   or just click it, to switch between day and night. */
(function () {
  'use strict';

  var KEY = 'masumTheme';
  var LEGACY_KEY = 'portfolio-public-theme';
  var root = document.documentElement;

  /* ---------- shared theme ---------- */

  function readPreference() {
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    try {
      var old = localStorage.getItem(LEGACY_KEY);
      if (old === 'light' || old === 'dark' || old === 'system') {
        try { localStorage.setItem(KEY, old); } catch (e2) {}
        return old;
      }
    } catch (e3) {}
    return 'system';
  }

  function resolveTheme(preference) {
    if (preference === 'dark' || preference === 'light') return preference;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    return 'light';
  }

  function themeColorFor(resolved, cord) {
    if (resolved === 'dark') return cord.getAttribute('data-theme-color-dark') || '#0B1120';
    return cord.getAttribute('data-theme-color-light') || '#F6F8F7';
  }

  var cord = document.getElementById('pullCord');
  var knob = document.getElementById('pullCordKnob');
  var canvas = document.getElementById('pullCordCanvas');
  if (!cord || !knob || !canvas) return;

  var preference = readPreference();

  function applyTheme(next, persist) {
    if (next !== 'light' && next !== 'dark' && next !== 'system') next = 'system';
    preference = next;
    var resolved = resolveTheme(next);
    root.dataset.themePreference = next;
    root.dataset.theme = resolved;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = themeColorFor(resolved, cord);
    var selects = document.querySelectorAll('[data-public-theme-select]');
    for (var i = 0; i < selects.length; i++) selects[i].value = next;
    if (persist) {
      try { localStorage.setItem(KEY, next); } catch (e) {}
    }
    updateKnobLabel();
  }

  function toggleTheme() {
    var current = resolveTheme(preference);
    applyTheme(current === 'dark' ? 'light' : 'dark', true);
  }

  /* Follow the operating system while the preference is "system". */
  if (window.matchMedia) {
    var media = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function () {
      if (preference === 'system') applyTheme('system', false);
    };
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onSystemChange);
    else if (typeof media.addListener === 'function') media.addListener(onSystemChange);
  }

  /* ---------- knob label ---------- */

  var lang = (root.getAttribute('lang') || 'en').slice(0, 2);
  function updateKnobLabel() {
    var night = root.dataset.theme === 'dark';
    var label = lang === 'bn'
      ? (night ? 'রাত মোড চলছে। টান দিয়ে দিন করুন।' : 'দিন মোড চলছে। টান দিয়ে রাত করুন।')
      : (night ? 'Night mode is on. Pull to switch to day.' : 'Day mode is on. Pull to switch to night.');
    knob.setAttribute('aria-label', label);
    knob.title = label;
    knob.setAttribute('aria-pressed', night ? 'true' : 'false');
  }

  /* ---------- rope physics (free drag in any direction) ---------- */

  var ctx = canvas.getContext('2d');
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, dpr = 1;
  var N = 12, SEG = 10, GRAV = 0.5, DAMP = 0.92, ITER = 18;
  var ROPE = (N - 1) * SEG;
  var anchor = { x: 0, y: 0 };
  var rest = { x: 0, y: ROPE };
  var pts = [], prev = [];
  var PULL = 32, REARM = 12, CLICK = 6;

  function sizeCanvas() {
    var rect = cord.getBoundingClientRect();
    W = Math.max(80, Math.round(rect.width));
    H = Math.max(120, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    anchor.x = W / 2;
    anchor.y = 0;
    rest.x = W / 2;
    rest.y = ROPE;
  }

  function resetRope() {
    pts = [];
    prev = [];
    for (var i = 0; i < N; i++) {
      pts.push({ x: anchor.x, y: i * SEG });
      prev.push({ x: anchor.x, y: i * SEG });
    }
  }

  function dist(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function clampToRope(p) {
    var dx = p.x - anchor.x, dy = p.y - anchor.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d > ROPE) {
      p.x = anchor.x + (dx / d) * ROPE;
      p.y = anchor.y + (dy / d) * ROPE;
    }
    p.x = Math.max(14, Math.min(W - 14, p.x));
    p.y = Math.max(14, Math.min(H - 14, p.y));
    return p;
  }

  var dragging = false, dragPos = null, pulled = false;
  var downAt = null, moved = 0, suppressClick = false;

  function localPos(e) {
    var r = cord.getBoundingClientRect();
    return clampToRope({ x: e.clientX - r.left, y: e.clientY - r.top });
  }

  knob.addEventListener('pointerdown', function (e) {
    dragging = true;
    moved = 0;
    downAt = { x: e.clientX, y: e.clientY };
    dragPos = localPos(e);
    try { knob.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });

  knob.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    dragPos = localPos(e);
    moved = Math.max(moved, Math.abs(e.clientX - downAt.x) + Math.abs(e.clientY - downAt.y));
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    dragPos = null;
    if (moved < CLICK && !pulled) {
      suppressClick = true;
      toggleTheme();
    }
  }

  knob.addEventListener('pointerup', endDrag);
  knob.addEventListener('pointercancel', endDrag);
  knob.addEventListener('click', function () {
    if (suppressClick) { suppressClick = false; return; }
    toggleTheme();
  });

  function step() {
    var i, p, pr;
    for (i = 1; i < N; i++) {
      p = pts[i]; pr = prev[i];
      var vx = (p.x - pr.x) * DAMP, vy = (p.y - pr.y) * DAMP;
      pr.x = p.x; pr.y = p.y;
      p.x += vx;
      p.y += vy + GRAV;
    }
    if (dragging && dragPos) {
      pts[N - 1].x = dragPos.x;
      pts[N - 1].y = dragPos.y;
    }
    for (var k = 0; k < ITER; k++) {
      pts[0].x = anchor.x;
      pts[0].y = anchor.y;
      for (var j = 0; j < N - 1; j++) {
        var a = pts[j], b = pts[j + 1];
        var dx = b.x - a.x, dy = b.y - a.y;
        var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
        var diff = (d - SEG) / d;
        if (j === 0) { b.x -= dx * diff; b.y -= dy * diff; }
        else {
          a.x += dx * diff * 0.5; a.y += dy * diff * 0.5;
          b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5;
        }
      }
      pts[0].x = anchor.x;
      pts[0].y = anchor.y;
      if (dragging && dragPos) {
        pts[N - 1].x = dragPos.x;
        pts[N - 1].y = dragPos.y;
      }
    }
    /* Pull far enough in ANY direction to switch. Re-arm near rest. */
    var end = pts[N - 1];
    var away = dist(end, rest);
    if (!pulled && away > PULL) {
      pulled = true;
      toggleTheme();
    }
    if (pulled && away < REARM) pulled = false;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < N - 1; i++) {
      var xc = (pts[i].x + pts[i + 1].x) / 2;
      var yc = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
    }
    ctx.lineTo(pts[N - 1].x, pts[N - 1].y);
    ctx.strokeStyle = root.dataset.theme === 'dark' ? 'rgba(230,240,225,0.6)' : 'rgba(20,60,60,0.45)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    var end = pts[N - 1];
    var half = knob.offsetWidth / 2 || 14;
    knob.style.transform = 'translate(' + (end.x - half) + 'px,' + (end.y - 2) + 'px)';
  }

  function frame() {
    step();
    draw();
    requestAnimationFrame(frame);
  }

  function drawStatic() {
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(anchor.x, anchor.y);
    ctx.lineTo(rest.x, rest.y);
    ctx.strokeStyle = root.dataset.theme === 'dark' ? 'rgba(230,240,225,0.6)' : 'rgba(20,60,60,0.45)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    var half = knob.offsetWidth / 2 || 14;
    knob.style.transform = 'translate(' + (rest.x - half) + 'px,' + (rest.y - 2) + 'px)';
  }

  sizeCanvas();
  resetRope();
  applyTheme(preference, false);
  updateKnobLabel();

  if (reducedMotion) {
    drawStatic();
  } else {
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', function () {
    sizeCanvas();
    resetRope();
    if (reducedMotion) drawStatic();
  });
})();
