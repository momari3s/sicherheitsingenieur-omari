/* Eigene, programmierte Kamerafahrt durch eine nächtlich beleuchtete Chemieanlage.
   Keine externen Bilder oder Videos, keine Datenübertragung. (c) Sicherheitsingenieur Omari */
(function () {
  var canvas = document.getElementById('anlage');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, DPR = 1, layers = [], running = true, t0 = performance.now();

  // deterministischer Zufall
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function metal(c, x, w, y0, y1, tone) {
    var g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(' + tone[0] + ',' + tone[1] + ',' + tone[2] + ',1)');
    g.addColorStop(0.35, 'rgba(' + Math.min(255, tone[0] + 70) + ',' + Math.min(255, tone[1] + 70) + ',' + Math.min(255, tone[2] + 60) + ',1)');
    g.addColorStop(0.7, 'rgba(' + tone[0] + ',' + tone[1] + ',' + tone[2] + ',1)');
    g.addColorStop(1, 'rgba(' + Math.max(0, tone[0] - 50) + ',' + Math.max(0, tone[1] - 50) + ',' + Math.max(0, tone[2] - 40) + ',1)');
    return g;
  }

  function warmGlow(c, x, y, r, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,214,130,' + a + ')');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }

  // Ebene vorab zeichnen: depth 0 (fern) bis 1 (nah)
  function buildLayer(depth, seed) {
    var r = rng(seed);
    var tileW = Math.round(W * 1.6);
    var off = document.createElement('canvas');
    off.width = tileW * DPR; off.height = H * DPR;
    var c = off.getContext('2d'); c.scale(DPR, DPR);
    var ground = H * (0.86 + depth * 0.06);
    var s = (0.45 + depth * 0.75) * (H / 620);            // Größe
    var tone = [Math.round(40 + depth * 95), Math.round(58 + depth * 95), Math.round(100 + depth * 85)];
    var haze = 1 - depth;
    var lights = [], beacons = [], stacks = [];
    var x = r() * 60;
    var lit = 0.25 + depth * 0.75;

    // Rohrbrücke über die ganze Kachel
    var rackY = ground - (70 + r() * 30) * s;
    c.fillStyle = metal(c, 0, 1, 0, 0, tone);
    for (var p = 0; p < 3; p++) {
      c.fillStyle = 'rgba(' + (tone[0] + 40) + ',' + (tone[1] + 40) + ',' + (tone[2] + 40) + ',' + (0.55 + depth * 0.4) + ')';
      c.fillRect(0, rackY + p * 7 * s, tileW, 3.5 * s);
    }
    for (var px = 0; px < tileW; px += 90 * s) {
      c.fillStyle = 'rgba(' + tone[0] + ',' + tone[1] + ',' + tone[2] + ',.9)';
      c.fillRect(px, rackY, 3 * s, ground - rackY);
    }

    while (x < tileW - 40 * s) {
      var type = r();
      if (type < 0.38) {
        // Kolonne mit Kuppel und Plattformen
        var cw = (16 + r() * 26) * s, ch = (150 + r() * 230) * s, top = ground - ch;
        c.fillStyle = metal(c, x, cw, top, ground, tone);
        c.fillRect(x, top + cw / 2, cw, ch - cw / 2);
        c.beginPath(); c.ellipse(x + cw / 2, top + cw / 2, cw / 2, cw / 2.2, 0, Math.PI, 0); c.fill();
        c.strokeStyle = 'rgba(30,45,70,.55)'; c.lineWidth = 1;
        for (var py = top + 40 * s; py < ground - 20 * s; py += (38 + r() * 30) * s) {
          c.fillStyle = 'rgba(25,40,65,.9)'; c.fillRect(x - 6 * s, py, cw + 12 * s, 2.2 * s);
          if (r() < lit) lights.push([x - 4 * s + r() * (cw + 8 * s), py + 2 * s, (10 + r() * 16) * s]);
        }
        c.fillStyle = 'rgba(25,40,65,.8)'; c.fillRect(x + cw + 3 * s, top + 30 * s, 1.5 * s, ch - 30 * s); // Leiter
        beacons.push([x + cw / 2, top - 2 * s]);
        if (r() < 0.25) stacks.push([x + cw / 2, top]);
        x += cw + (30 + r() * 70) * s;
      } else if (type < 0.55) {
        // Kugeltank
        var rr = (28 + r() * 26) * s, cy = ground - rr - 18 * s;
        var g = c.createRadialGradient(x + rr * 0.7, cy - rr * 0.4, rr * 0.1, x + rr, cy, rr * 1.1);
        g.addColorStop(0, 'rgb(' + Math.min(255, tone[0] + 90) + ',' + Math.min(255, tone[1] + 90) + ',' + Math.min(255, tone[2] + 80) + ')');
        g.addColorStop(1, 'rgb(' + (tone[0] - 30) + ',' + (tone[1] - 30) + ',' + (tone[2] - 20) + ')');
        c.fillStyle = g; c.beginPath(); c.arc(x + rr, cy, rr, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(25,40,65,.9)';
        for (var lg = 0; lg < 4; lg++) c.fillRect(x + rr * 0.2 + lg * rr * 0.5, cy + rr * 0.5, 3 * s, ground - cy - rr * 0.5);
        lights.push([x + rr, ground - 8 * s, 26 * s]);
        x += rr * 2 + (40 + r() * 60) * s;
      } else if (type < 0.72) {
        // Liegender Behälter auf Stahlgerüst mit Beleuchtung darunter
        var dw = (110 + r() * 120) * s, dh = (26 + r() * 16) * s, dy = ground - (60 + r() * 40) * s;
        c.fillStyle = 'rgba(25,40,65,.9)';
        for (var sx = x; sx < x + dw; sx += 22 * s) c.fillRect(sx, dy, 2.5 * s, ground - dy);
        c.fillRect(x, dy + dh + 12 * s, dw, 2.5 * s);
        var vg = c.createLinearGradient(0, dy - dh, 0, dy + dh);
        vg.addColorStop(0, 'rgb(' + (tone[0] + 60) + ',' + (tone[1] + 60) + ',' + (tone[2] + 50) + ')');
        vg.addColorStop(1, 'rgb(' + (tone[0] - 20) + ',' + (tone[1] - 20) + ',' + (tone[2] - 10) + ')');
        c.fillStyle = vg; c.beginPath();
        c.ellipse(x + dh, dy, dh, dh, 0, Math.PI / 2, Math.PI * 1.5); c.lineTo(x + dw - dh, dy - dh);
        c.ellipse(x + dw - dh, dy, dh, dh, 0, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill();
        for (var lx = x + 15 * s; lx < x + dw; lx += (26 + r() * 20) * s) if (r() < lit) lights.push([lx, dy + dh + 14 * s, (16 + r() * 14) * s]);
        x += dw + (30 + r() * 60) * s;
      } else if (type < 0.84) {
        // Kamin
        var kw = (7 + r() * 8) * s, kh = (200 + r() * 200) * s;
        c.fillStyle = metal(c, x, kw, 0, 0, tone); c.fillRect(x, ground - kh, kw, kh);
        c.fillStyle = 'rgba(220,60,60,.8)'; c.fillRect(x, ground - kh + 8 * s, kw, 3 * s);
        beacons.push([x + kw / 2, ground - kh - 2 * s]);
        stacks.push([x + kw / 2, ground - kh]);
        x += kw + (40 + r() * 80) * s;
      } else {
        // Betriebsgebäude mit Fenstern
        var bw = (70 + r() * 90) * s, bh = (50 + r() * 50) * s;
        c.fillStyle = 'rgb(' + (tone[0] - 20) + ',' + (tone[1] - 15) + ',' + (tone[2] - 5) + ')';
        c.fillRect(x, ground - bh, bw, bh);
        for (var wy = ground - bh + 10 * s; wy < ground - 12 * s; wy += 14 * s)
          for (var wx = x + 8 * s; wx < x + bw - 10 * s; wx += 14 * s)
            if (r() < 0.55 * lit + 0.1) { c.fillStyle = 'rgba(255,215,140,' + (0.5 + r() * 0.5) + ')'; c.fillRect(wx, wy, 6 * s, 5 * s); }
        x += bw + (30 + r() * 50) * s;
      }
    }

    // Dunst für ferne Ebenen
    if (haze > 0) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(25,60,150,' + (haze * 0.55) + ')'; c.fillRect(0, 0, tileW, ground); c.globalCompositeOperation = 'source-over'; }
    // Lichter fest einzeichnen
    lights.forEach(function (l) { warmGlow(c, l[0], l[1], l[2] * 1.1, 0.15 + depth * 0.25); c.fillStyle = 'rgba(255,240,200,.95)'; c.fillRect(l[0] - 1.2 * s, l[1] - 1.2 * s, 2.4 * s, 2.4 * s); });
    // warmes Licht am Boden
    var bg = c.createLinearGradient(0, ground - 60 * s, 0, ground);
    bg.addColorStop(0, 'rgba(255,190,100,0)'); bg.addColorStop(1, 'rgba(255,190,100,' + (0.06 + depth * 0.12) + ')');
    c.fillStyle = bg; c.fillRect(0, ground - 60 * s, tileW, 60 * s);
    // Boden
    c.fillStyle = 'rgb(' + Math.round(10 + depth * 4) + ',' + Math.round(18 + depth * 4) + ',' + Math.round(34 + depth * 4) + ')';
    c.fillRect(0, ground, tileW, H - ground);

    return { img: off, w: tileW, speed: 8 + depth * depth * 110, depth: depth, beacons: beacons, stacks: stacks, s: s, x: 0, puffs: [] };
  }

  // Vordergrund: Laternen und Geländer, die schnell vorbeiziehen (Gehgefühl)
  function drawForeground(time) {
    var speed = 190, spacing = W * 0.55, off = (time * speed) % spacing;
    var gy = H * 0.97;
    ctx.fillStyle = '#060d19'; ctx.fillRect(0, gy, W, H - gy);
    ctx.strokeStyle = 'rgba(160,180,210,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy - 26); ctx.lineTo(W, gy - 26); ctx.moveTo(0, gy - 13); ctx.lineTo(W, gy - 13); ctx.stroke();
    for (var x = -off; x < W + spacing; x += spacing) {
      ctx.fillStyle = '#0b1424'; ctx.fillRect(x, gy - H * 0.42, 5, H * 0.42);
      ctx.fillRect(x - 14, gy - H * 0.42, 28, 5);
      var g = ctx.createRadialGradient(x, gy - H * 0.41, 0, x, gy - H * 0.41, 90);
      g.addColorStop(0, 'rgba(255,200,110,.35)'); g.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, gy - H * 0.41, 90, 0, Math.PI * 2); ctx.fill();
      for (var fx = x - spacing; fx < x; fx += 40) { ctx.fillStyle = 'rgba(130,150,185,.25)'; ctx.fillRect(fx, gy - 30, 2, 30); }
    }
  }

  function sky() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#071a4a'); g.addColorStop(0.55, '#0f3a9c'); g.addColorStop(0.9, '#2459c9'); g.addColorStop(1, '#2a63d4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    W = Math.max(320, Math.round(rect.width)); H = Math.max(300, Math.round(rect.height));
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    layers = [buildLayer(0.0, 11), buildLayer(0.3, 23), buildLayer(0.6, 37), buildLayer(0.95, 51)];
  }

  function frame(now) {
    var time = (now - t0) / 1000;
    var bob = reduce ? 0 : Math.sin(time * Math.PI * 2 * 0.9) * 2.2;   // leichtes Wippen beim Gehen
    sky();
    layers.forEach(function (L) {
      var x = -((time * L.speed) % L.w);
      var y = bob * L.depth;
      ctx.drawImage(L.img, x, y, L.w, H);
      ctx.drawImage(L.img, x + L.w, y, L.w, H);
      // blinkende Warnlichter
      var on = Math.floor(time * 1.4) % 2 === 0;
      if (on || reduce) L.beacons.forEach(function (b) {
        [x, x + L.w].forEach(function (ox) {
          var bx = b[0] + ox; if (bx < -10 || bx > W + 10) return;
          ctx.fillStyle = 'rgba(255,60,60,.95)'; ctx.beginPath(); ctx.arc(bx, b[1] + y, 2 + L.depth * 1.5, 0, Math.PI * 2); ctx.fill();
          var g = ctx.createRadialGradient(bx, b[1] + y, 0, bx, b[1] + y, 12); g.addColorStop(0, 'rgba(255,60,60,.35)'); g.addColorStop(1, 'rgba(255,60,60,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, b[1] + y, 12, 0, Math.PI * 2); ctx.fill();
        });
      });
      // Dampf aus Kaminen
      L.stacks.forEach(function (st, i) {
        [x, x + L.w].forEach(function (ox) {
          var sx = st[0] + ox; if (sx < -100 || sx > W + 100) return;
          for (var k = 0; k < 4; k++) {
            var ph = ((time * 0.18 + k / 5 + i * 0.13) % 1);
            var rad = (3 + ph * 16) * L.s;
            ctx.fillStyle = 'rgba(210,225,245,' + (0.12 * (1 - ph)) + ')';
            ctx.beginPath(); ctx.arc(sx + ph * 50 * L.s, st[1] + y - ph * 120 * L.s, rad, 0, Math.PI * 2); ctx.fill();
          }
        });
      });
    });
    drawForeground(time);
    if (running && !reduce) requestAnimationFrame(frame);
  }

  resize();
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 200); });
  document.addEventListener('visibilitychange', function () { var was = running; running = !document.hidden; if (running && !was && !reduce) requestAnimationFrame(frame); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { var was = running; running = e[0].isIntersecting && !document.hidden; if (running && !was && !reduce) requestAnimationFrame(frame); }).observe(canvas);
  requestAnimationFrame(frame);
})();
