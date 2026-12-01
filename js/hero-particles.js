/*
 * Active Brains – homepage hero particle field.
 * Lightweight canvas animation: small drifting dashes and dots in brand
 * orange, blue and light grey, with a gentle cursor response on desktop.
 * - Sits behind hero content (pointer-events: none, never captures input).
 * - Pauses when the hero is off-screen or the tab is hidden.
 * - Honours prefers-reduced-motion (renders one static frame, no loop).
 * - Lower density on small screens; device pixel ratio capped at 2.
 */
(function () {
  'use strict';

  var hero = document.querySelector('.ab-hero');
  if (!hero || !window.HTMLCanvasElement) return;
  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;

  canvas.className = 'ab-hero-particles';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;display:block;' +
    'pointer-events:none;z-index:0;opacity:0;transition:opacity 1.4s ease';
  hero.insertBefore(canvas, hero.firstChild);

  // Brand palette (rgb) with selection weights.
  var PALETTE = [
    { rgb: '243,80,9', weight: 0.28 },   // brand orange  #f35009
    { rgb: '26,169,232', weight: 0.30 }, // brand blue    #1aa9e8
    { rgb: '205,216,228', weight: 0.42 } // light grey
  ];

  var reducedMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var finePointerMQ = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;

  var particles = [];
  var width = 0, height = 0, dpr = 1;
  var rafId = 0, lastTime = 0, elapsed = 0;
  var inView = true, running = false;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, active: false, strength: 0 };
  var MOUSE_RADIUS = 170;

  function rand(min, max) { return min + Math.random() * (max - min); }

  function pickColour() {
    var r = Math.random(), acc = 0;
    for (var i = 0; i < PALETTE.length; i++) {
      acc += PALETTE[i].weight;
      if (r <= acc) return PALETTE[i].rgb;
    }
    return PALETTE[PALETTE.length - 1].rgb;
  }

  function targetCount() {
    var small = width < 760;
    var area = width * height;
    var n = Math.round(area / (small ? 24000 : 14500));
    return Math.max(small ? 18 : 36, Math.min(small ? 42 : 96, n));
  }

  function makeParticle(x, y) {
    var dir = rand(0, Math.PI * 2);
    return {
      x: x, y: y,
      dir: dir,                         // drift heading
      speed: rand(5, 15),               // px per second – slow
      turnFreq: rand(0.05, 0.18),       // how quickly the heading wanders
      turnAmp: rand(0.15, 0.45),
      phase: rand(0, Math.PI * 2),
      px: 0, py: 0,                     // cursor push velocity
      angle: dir,                       // rendered orientation (eased)
      dash: Math.random() < 0.72,       // dash or dot
      len: rand(4, 9),
      size: rand(1.4, 2.1),
      alpha: rand(0.32, 0.68),
      twinkle: rand(0.3, 0.9),
      colour: pickColour()
    };
  }

  function syncCount() {
    var n = targetCount();
    while (particles.length < n) particles.push(makeParticle(rand(0, width), rand(0, height)));
    if (particles.length > n) particles.length = n;
  }

  function resize() {
    var rect = hero.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width));
    var h = Math.max(1, Math.round(rect.height));
    if (w === width && h === height) return;
    // Keep existing particles in proportionally the same place.
    if (width && height) {
      var sx = w / width, sy = h / height;
      for (var i = 0; i < particles.length; i++) { particles[i].x *= sx; particles[i].y *= sy; }
    }
    width = w; height = h;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    syncCount();
    if (!running) draw();
  }

  function update(dt) {
    elapsed += dt;
    // Ease the tracked cursor so the response feels smooth, and fade it in/out.
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 6);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 6);
    mouse.strength += ((mouse.active ? 1 : 0) - mouse.strength) * Math.min(1, dt * 3);

    var margin = 20;
    var damping = Math.exp(-2.6 * dt);
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var heading = p.dir + Math.sin(elapsed * p.turnFreq * Math.PI * 2 + p.phase) * p.turnAmp;
      var vx = Math.cos(heading) * p.speed;
      var vy = Math.sin(heading) * p.speed;

      if (mouse.strength > 0.01) {
        var dx = p.x - mouse.x, dy = p.y - mouse.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < MOUSE_RADIUS * MOUSE_RADIUS && d2 > 0.01) {
          var d = Math.sqrt(d2);
          var f = 1 - d / MOUSE_RADIUS;
          var force = f * f * 140 * mouse.strength; // gentle push away
          p.px += (dx / d) * force * dt;
          p.py += (dy / d) * force * dt;
        }
      }
      p.px *= damping; p.py *= damping;

      var tvx = vx + p.px, tvy = vy + p.py;
      p.x += tvx * dt;
      p.y += tvy * dt;

      // Orientation eases toward direction of travel.
      var target = Math.atan2(tvy, tvx);
      var diff = Math.atan2(Math.sin(target - p.angle), Math.cos(target - p.angle));
      p.angle += diff * Math.min(1, dt * 3);

      if (p.x < -margin) p.x = width + margin; else if (p.x > width + margin) p.x = -margin;
      if (p.y < -margin) p.y = height + margin; else if (p.y > height + margin) p.y = -margin;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = p.alpha * (0.82 + 0.18 * Math.sin(elapsed * p.twinkle * Math.PI * 2 + p.phase));
      ctx.globalAlpha = a;
      if (p.dash) {
        var hx = Math.cos(p.angle) * p.len * 0.5, hy = Math.sin(p.angle) * p.len * 0.5;
        ctx.strokeStyle = 'rgb(' + p.colour + ')';
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x - hx, p.y - hy);
        ctx.lineTo(p.x + hx, p.y + hy);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgb(' + p.colour + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    var dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    update(dt);
    draw();
    rafId = window.requestAnimationFrame(frame);
  }

  function isReduced() { return !!(reducedMQ && reducedMQ.matches); }

  function start() {
    if (running || isReduced() || !inView || document.hidden) return;
    running = true;
    lastTime = 0;
    rafId = window.requestAnimationFrame(frame);
  }

  function stop() {
    if (!running) return;
    running = false;
    window.cancelAnimationFrame(rafId);
  }

  function refreshState() {
    if (isReduced()) { stop(); draw(); return; }
    if (inView && !document.hidden) start(); else stop();
  }

  // Cursor response (desktop / fine pointers only).
  function onPointerMove(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var rect = hero.getBoundingClientRect();
    mouse.tx = e.clientX - rect.left;
    mouse.ty = e.clientY - rect.top;
    if (!mouse.active) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    mouse.active = true;
  }
  function onPointerLeave() { mouse.active = false; }
  if (finePointerMQ && finePointerMQ.matches) {
    hero.addEventListener('pointermove', onPointerMove, { passive: true });
    hero.addEventListener('pointerleave', onPointerLeave, { passive: true });
  }

  // Pause when off-screen.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
      refreshState();
    }, { threshold: 0 }).observe(hero);
  }

  // Pause when the tab is hidden.
  document.addEventListener('visibilitychange', refreshState);

  // React to reduced-motion preference changes.
  if (reducedMQ) {
    if (reducedMQ.addEventListener) reducedMQ.addEventListener('change', refreshState);
    else if (reducedMQ.addListener) reducedMQ.addListener(refreshState);
  }

  // Track size changes without layout thrash.
  if ('ResizeObserver' in window) {
    var resizeQueued = false;
    new ResizeObserver(function () {
      if (resizeQueued) return;
      resizeQueued = true;
      window.requestAnimationFrame(function () { resizeQueued = false; resize(); });
    }).observe(hero);
  } else {
    window.addEventListener('resize', resize, { passive: true });
  }

  resize();
  draw();
  canvas.style.opacity = '1';
  refreshState();
})();
