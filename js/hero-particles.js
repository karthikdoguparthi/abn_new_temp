/*
 * Active Brains – homepage hero particle vortex.
 * Canvas animation: dots and rounded dashes in brand orange, blue and a
 * subtle purple stream outward along slowly rotating spiral arms, with a
 * soft opening "bloom" on load and a smooth cursor response on desktop.
 * - Sits behind hero content (pointer-events: none, never captures input).
 * - Pauses when the hero is off-screen or the tab is hidden.
 * - Honours prefers-reduced-motion (renders one static frame, no loop).
 * - Desktop and laptop only: on phones and tablets (narrow screens or touch
 *   as the primary input) nothing is created – no canvas, loop or listeners.
 *   Crossing the breakpoint (resize, orientation change) starts or fully
 *   tears down the animation.
 * - Device pixel ratio capped at 2.
 * - Particles behind the hero copy are dimmed to keep text readable.
 */
(function () {
  'use strict';

  var hero = document.querySelector('.ab-hero');
  if (!hero || !window.HTMLCanvasElement) return;

  if (!window.matchMedia) return;

  // Desktop/laptop: wide viewport with a mouse or trackpad as the primary input.
  // Phones and tablets (including large tablets in landscape) do not match.
  var desktopMQ = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
  var destroyVortex = null;

  function applyBreakpoint() {
    if (desktopMQ.matches) {
      if (!destroyVortex) destroyVortex = createVortex();
    } else if (destroyVortex) {
      destroyVortex();
      destroyVortex = null;
    }
  }

  function createVortex() {
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;

    canvas.className = 'ab-hero-particles';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;display:block;' +
      'pointer-events:none;z-index:0;opacity:0;transition:opacity .8s ease';
    hero.insertBefore(canvas, hero.firstChild);

    var PALETTE = [
      { css: 'rgb(243,80,9)', weight: 0.36 },   // brand orange #f35009
      { css: 'rgb(26,169,232)', weight: 0.40 }, // brand blue   #1aa9e8
      { css: 'rgb(150,132,255)', weight: 0.24 } // subtle purple
    ];

    var TAU = Math.PI * 2;
    var ARMS = 4;
    var TWIST = 3.4;          // radians an arm curls from centre to edge
    var SPIN = 0.16;          // pattern rotation, rad/s
    var BLOOM = 1.8;          // seconds for the opening animation
    var MOUSE_RADIUS = 190;

    var reducedMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var finePointerMQ = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;
    var intro = hero.querySelector('.ab-intro');

    var particles = [];
    var width = 0, height = 0, dpr = 1, small = false;
    var cx = 0, cy = 0, rMin = 0, rMax = 0, sx = 1, sy = 1;
    var textBox = null;
    var rafId = 0, lastTime = 0, elapsed = 0;
    var inView = true, running = false;
    var mouse = { x: 0, y: 0, tx: 0, ty: 0, active: false, strength: 0 };
    var pull = { x: 0, y: 0 }; // vortex centre offset toward the cursor

    function rand(min, max) { return min + Math.random() * (max - min); }
    function smooth(e0, e1, x) { var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

    function pickColour() {
      var r = Math.random(), acc = 0;
      for (var i = 0; i < PALETTE.length; i++) { acc += PALETTE[i].weight; if (r <= acc) return PALETTE[i].css; }
      return PALETTE[0].css;
    }

    function targetCount() {
      var area = width * height;
      return small
        ? Math.max(110, Math.min(160, Math.round(area / 3200)))
        : Math.max(210, Math.min(300, Math.round(area / 3800)));
    }

    function seed(p) {
      p.arm = Math.floor(Math.random() * ARMS);
      p.lat = rand(-1, 1) * rand(0.2, 1);       // lateral spread across the arm
      p.jit = rand(-0.06, 0.06);                // angular variation
      p.speed = rand(0.7, 1.35);                // outward speed variation
      p.wave = rand(0.6, 1.6);                  // lateral wave frequency
      p.phase = rand(0, TAU);
      p.colour = pickColour();
      p.dash = Math.random() < 0.6;
      p.len = rand(7, 15);
      p.size = p.dash ? rand(2.2, 3.2) : rand(1.8, 3.2);
      p.alpha = rand(0.6, 0.95);
      p.hasPrev = false;
    }

    function makeParticle() {
      var p = { s: Math.random(), x: 0, y: 0, px: 0, py: 0, ox: 0, oy: 0, angle: 0 };
      seed(p);
      return p;
    }

    function syncCount() {
      var n = targetCount();
      while (particles.length < n) particles.push(makeParticle());
      if (particles.length > n) particles.length = n;
    }

    function layout() {
      small = width < 760;
      cx = width * (small ? 0.5 : 0.57);
      cy = height * (small ? 0.42 : 0.5);
      var reach = Math.sqrt(width * width + height * height);
      rMin = reach * 0.03;
      rMax = small ? height * 0.62 : reach * 0.6;
      sx = small ? 0.62 : 1.2;  // tall ellipse on phones, wide on desktop
      sy = small ? 1 : 0.78;
      textBox = null;
      if (intro && !small) {
        var hr = hero.getBoundingClientRect(), ir = intro.getBoundingClientRect();
        textBox = { l: ir.left - hr.left - 24, t: ir.top - hr.top - 24, r: ir.right - hr.left + 24, b: ir.bottom - hr.top + 24 };
      } else if (intro) {
        var hr2 = hero.getBoundingClientRect(), ir2 = intro.getBoundingClientRect();
        textBox = { l: 0, t: ir2.top - hr2.top - 16, r: width, b: ir2.bottom - hr2.top + 16 };
      }
    }

    function resize() {
      var rect = hero.getBoundingClientRect();
      var w = Math.max(1, Math.round(rect.width));
      var h = Math.max(1, Math.round(rect.height));
      if (w === width && h === height) return;
      width = w; height = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      layout();
      syncCount();
      for (var i = 0; i < particles.length; i++) particles[i].hasPrev = false;
      if (!running) { update(0); draw(); }
    }

    function update(dt) {
      elapsed += dt;
      var bloom = 1 - Math.pow(1 - Math.min(1, elapsed / BLOOM), 3); // ease-out cubic
      var span = rMax - rMin;
      var rot = elapsed * SPIN;

      mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 7);
      mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 7);
      mouse.strength += ((mouse.active ? 1 : 0) - mouse.strength) * Math.min(1, dt * 3);
      var pullTX = mouse.active ? (mouse.x - cx) * 0.22 : 0;
      var pullTY = mouse.active ? (mouse.y - cy) * 0.22 : 0;
      pull.x += (pullTX - pull.x) * Math.min(1, dt * 1.8);
      pull.y += (pullTY - pull.y) * Math.min(1, dt * 1.8);
      var ccx = cx + pull.x, ccy = cy + pull.y;
      var follow = Math.min(1, dt * 8);
      var R2 = MOUSE_RADIUS * MOUSE_RADIUS;

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        // Outward flow: ~45-90 px/s along the arm, faster further out.
        p.s += dt * p.speed * (48 + 40 * p.s) / span;
        if (p.s > 1) { p.s -= 1; seed(p); }

        var r = (rMin + p.s * span) * (0.2 + 0.8 * bloom);
        var theta = p.arm * TAU / ARMS + p.s * TWIST + rot + p.jit;
        // Arm width grows outward; a travelling wave makes each stream ripple.
        var lateral = p.lat * (6 + 34 * p.s) + Math.sin(elapsed * p.wave + p.phase + p.s * 9) * (3 + 10 * p.s);
        var cos = Math.cos(theta), sin = Math.sin(theta);
        var bx = ccx + (r * cos - lateral * sin) * sx;
        var by = ccy + (r * sin + lateral * cos) * sy;

        // Cursor: particles part smoothly around the pointer.
        var tox = 0, toy = 0;
        if (mouse.strength > 0.01) {
          var dx = bx - mouse.x, dy = by - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) {
            var d = Math.sqrt(d2), f = 1 - d / MOUSE_RADIUS;
            var push = f * f * MOUSE_RADIUS * 0.45 * mouse.strength;
            tox = dx / d * push; toy = dy / d * push;
          }
        }
        p.ox += (tox - p.ox) * follow;
        p.oy += (toy - p.oy) * follow;

        var nx = bx + p.ox, ny = by + p.oy;
        if (p.hasPrev && dt > 0) {
          var vx = nx - p.x, vy = ny - p.y;
          if (vx * vx + vy * vy > 0.0004) {
            var target = Math.atan2(vy, vx);
            var diff = Math.atan2(Math.sin(target - p.angle), Math.cos(target - p.angle));
            p.angle += diff * Math.min(1, dt * 10);
          }
        } else {
          p.angle = theta + Math.PI / 2 - 0.35; // tangential start
          p.hasPrev = true;
        }
        p.x = nx; p.y = ny;
      }
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      var tb = textBox;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        if (p.x < -30 || p.y < -30 || p.x > width + 30 || p.y > height + 30) continue;
        var a = p.alpha * smooth(0, 0.08, p.s) * (1 - smooth(0.88, 1, p.s));
        if (tb && p.x > tb.l && p.x < tb.r && p.y > tb.t && p.y < tb.b) a *= small ? 0.6 : 0.5;
        if (a < 0.02) continue;
        var scale = 0.7 + 0.55 * p.s; // subtle depth: larger toward the edges
        ctx.globalAlpha = a;
        if (p.dash) {
          var half = p.len * scale * 0.5;
          var hx = Math.cos(p.angle) * half, hy = Math.sin(p.angle) * half;
          ctx.strokeStyle = p.colour;
          ctx.lineWidth = p.size * scale;
          ctx.beginPath();
          ctx.moveTo(p.x - hx, p.y - hy);
          ctx.lineTo(p.x + hx, p.y + hy);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.colour;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * scale, 0, TAU);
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
      if (isReduced()) {
        stop();
        if (elapsed < BLOOM) { elapsed = BLOOM + 1; } // show the settled spiral
        update(0); draw();
        return;
      }
      if (inView && !document.hidden) start(); else stop();
    }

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

    var io = null, ro = null, destroyed = false;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
        refreshState();
      }, { threshold: 0 });
      io.observe(hero);
    }

    document.addEventListener('visibilitychange', refreshState);

    if (reducedMQ) {
      if (reducedMQ.addEventListener) reducedMQ.addEventListener('change', refreshState);
      else if (reducedMQ.addListener) reducedMQ.addListener(refreshState);
    }

    if ('ResizeObserver' in window) {
      var resizeQueued = false;
      ro = new ResizeObserver(function () {
        if (resizeQueued) return;
        resizeQueued = true;
        window.requestAnimationFrame(function () { resizeQueued = false; if (!destroyed) resize(); });
      });
      ro.observe(hero);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    resize();
    if (isReduced()) elapsed = BLOOM + 1;
    update(0);
    draw();
    canvas.style.opacity = '1';
    refreshState();

    // Full teardown: stop the loop, drop every listener/observer, remove the canvas.
    return function destroy() {
      destroyed = true;
      stop();
      if (io) io.disconnect();
      if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', refreshState);
      if (reducedMQ) {
        if (reducedMQ.removeEventListener) reducedMQ.removeEventListener('change', refreshState);
        else if (reducedMQ.removeListener) reducedMQ.removeListener(refreshState);
      }
      hero.removeEventListener('pointermove', onPointerMove);
      hero.removeEventListener('pointerleave', onPointerLeave);
      particles.length = 0;
      canvas.width = canvas.height = 0; // release the backing store
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    };
  }

  if (desktopMQ.addEventListener) desktopMQ.addEventListener('change', applyBreakpoint);
  else if (desktopMQ.addListener) desktopMQ.addListener(applyBreakpoint);
  applyBreakpoint();
})();
