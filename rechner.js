/* Fachrechner Sicherheitsingenieur Omari.
   Alle Berechnungen laufen ausschließlich im Browser. Es werden keine Eingaben übertragen oder gespeichert.
   Die Texte kommen aus rechner.strings.js (window.RECHNER_S), je Sprache eine Datei. */
(function () {
  'use strict';
  var S = window.RECHNER_S || {}, LOC = S.locale || 'de-DE';

  function t(k, v) {
    var s = S[k]; if (s == null) return k;
    return v ? s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : m; }) : s;
  }
  function num(id) {
    var e = document.getElementById(id);
    if (!e) return NaN;
    var s = String(e.value).replace(',', '.').trim();
    return s === '' ? NaN : parseFloat(s);
  }
  function val(id) { var e = document.getElementById(id); return e ? e.value : ''; }
  function chk(id) { var e = document.getElementById(id); return !!(e && e.checked); }
  function f(x, d) { return x.toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function ok(x) { return typeof x === 'number' && isFinite(x); }

  function out(id, big, label, st, stText, items) {
    var o = document.getElementById('o-' + id);
    if (!o) return;
    var h = '<div class="res-top"><div><div class="res-big" dir="ltr">' + big + '</div><div class="res-label">' + label + '</div></div>';
    if (stText) h += '<span class="pill ' + st + '">' + stText + '</span>';
    h += '</div>';
    if (items && items.length) h += '<ul class="res-list"><li>' + items.join('</li><li>') + '</li></ul>';
    o.innerHTML = h;
  }
  function leer(id, text) {
    var o = document.getElementById('o-' + id);
    if (o) o.innerHTML = '<p class="res-empty">' + (text || t('empty')) + '</p>';
  }
  function rows(prefix, cols) {
    var r = [], i, j, row, any;
    for (i = 1; i <= 5; i++) {
      row = {}; any = false;
      for (j = 0; j < cols.length; j++) { row[cols[j]] = num(prefix + '-' + cols[j] + i); if (ok(row[cols[j]])) any = true; }
      if (any) r.push(row);
    }
    return r;
  }

  var C = {};

  /* 1. DGUV Vorschrift 2: Grundbetreuung */
  C.v2 = function () {
    var vz = num('v2-vz'), t30 = num('v2-t30'), t20 = num('v2-t20'), g = val('v2-gruppe');
    vz = ok(vz) ? vz : 0; t30 = ok(t30) ? t30 : 0; t20 = ok(t20) ? t20 : 0;
    var n = vz + 0.75 * t30 + 0.5 * t20;
    if (n <= 0) return leer('v2');
    var fak = { I: 2.5, II: 1.5, III: 0.5 }[g];
    var h = n * fak, min = Math.max(0.2 * h, 0.2 * n), frei = Math.max(0, h - 2 * min);
    var items = [t('v2_i1', { n: f(n, 2) }), t('v2_i2', { g: g, fak: f(fak, 1) }), t('v2_i3', { min: f(min, 1) }),
      t('v2_i4', { min: f(min, 1) }), t('v2_i5', { frei: f(frei, 1) }), t('v2_i6')];
    if (n <= 20) items.push(t('v2_i7'));
    out('v2', t('v2_big', { h: f(h, 1) }), t('v2_label'), 'info', t('v2_pill'), items);
  };

  /* 2. Erste Hilfe */
  C.eh = function () {
    var n = num('eh-n'), art = val('eh-art'), gef = chk('eh-gef');
    if (!ok(n) || n < 1) return leer('eh');
    n = Math.floor(n);
    var q = art === 'verwaltung' ? 0.05 : 0.10, eh;
    if (n < 2) eh = 0; else if (n <= 20) eh = 1; else eh = Math.ceil(n * q);
    var s1, s2, step, kasten;
    if (art === 'verwaltung') { s1 = 50; s2 = 300; step = 300; }
    else if (art === 'herstellung') { s1 = 20; s2 = 100; step = 100; }
    else { s1 = 10; s2 = 50; step = 50; }
    if (n <= s1) kasten = t('eh_kit_small');
    else if (n <= s2) kasten = t('eh_kit_large', { n: 1 });
    else kasten = t('eh_kit_large', { n: 1 + Math.ceil((n - s2) / step) });
    var raum, san;
    if (art === 'baustelle') { raum = n > 50; san = n > 100; }
    else { raum = n > 1000 || (n > 100 && gef); san = n > 1500 || (n > 250 && gef); }
    var items = [
      eh === 0 ? t('eh_one') : (n <= 20 ? t('eh_upto20') : t('eh_pct', { q: q * 100 })),
      t('eh_kit', { k: kasten }),
      t('eh_room', { v: raum ? t('required') : t('not_required') }),
      t('eh_san', { v: san ? t('required') : t('not_required') }),
      t('eh_plan')];
    out('eh', String(eh), t('eh_label'), 'info', t('eh_pill'), items);
  };

  /* 3. Arbeitszeit, Pausen, Ruhezeit */
  function zeit(id) { var m = /^(\d{1,2}):(\d{2})$/.exec(val(id)); return m ? (+m[1]) * 60 + (+m[2]) : NaN; }
  function hm(min) { var h = Math.floor(min / 60), m = Math.round(min - h * 60); return t('hm', { h: h, m: (m < 10 ? '0' : '') + m }); }
  C.az = function () {
    var a = zeit('az-beginn'), e = zeit('az-ende'), p = num('az-pause'), nx = zeit('az-next');
    if (!ok(a) || !ok(e)) return leer('az');
    p = ok(p) && p > 0 ? p : 0;
    var brutto = e - a; if (brutto <= 0) brutto += 1440;
    var netto = brutto - p;
    if (netto <= 0) return leer('az', t('az_err'));
    var soll = netto > 540 ? 45 : (netto > 360 ? 30 : 0);
    var st = 'ok', txt = t('az_ok'), items = [t('az_pres', { b: hm(brutto), p: p })];
    if (p >= soll) items.push(soll ? t('az_p_ok', { s: soll }) : t('az_p_none'));
    else { items.push(t('az_p_bad', { s: soll, p: p })); st = 'bad'; txt = t('az_pill_pause'); }
    if (netto > 600) { items.push(t('az_over10')); st = 'bad'; txt = t('az_pill_max'); }
    else if (netto > 480) { items.push(t('az_over8')); if (st === 'ok') { st = 'warn'; txt = t('az_pill_comp'); } }
    if (ok(nx)) {
      var ruhe = ((nx - e) % 1440 + 1440) % 1440; if (ruhe === 0) ruhe = 1440;
      if (ruhe >= 660) items.push(t('az_rest_ok', { r: hm(ruhe) }));
      else { items.push(t('az_rest_bad', { r: hm(ruhe) })); if (st !== 'bad') txt = t('az_pill_rest'); st = 'bad'; }
    }
    items.push(t('az_rule'));
    out('az', hm(netto), t('az_label'), st, txt, items);
  };

  /* 4. Feuerlöscher und Löschmitteleinheiten */
  C.fl = function () {
    var A = num('fl-a'), g = num('fl-g'), le = num('fl-le');
    if (!ok(A) || A <= 0) return leer('fl');
    g = ok(g) && g >= 1 ? Math.floor(g) : 1;
    var stufen = [[50, 6], [100, 9], [200, 12], [300, 15], [400, 18], [500, 21], [600, 24], [700, 27], [800, 30], [900, 33], [1000, 36]], soll = 0, i;
    for (i = 0; i < stufen.length; i++) if (A <= stufen[i][0]) { soll = stufen[i][1]; break; }
    if (!soll) soll = 36 + 6 * Math.ceil((A - 1000) / 250);
    var n = Math.max(Math.ceil(soll / le), g);
    var rating = { 6: '21A / 113B', 9: '27A / 144B', 10: '34A', 12: '43A / 183B', 15: '55A / 233B' }[le];
    var items = [t('fl_i1', { a: f(A, 0), soll: soll }), t('fl_i2', { n: n, le: le, sum: n * le, r: rating }), t('fl_i3')];
    if (g > 1) items.push(t('fl_i3g', { g: g }));
    items.push(t('fl_i4'), t('fl_i5'));
    out('fl', String(n), t('fl_label', { le: le }), 'info', t('fl_pill', { soll: soll }), items);
  };

  /* 5. Brandschutzhelfer */
  C.bsh = function () {
    var n = num('bsh-n'), q = num('bsh-q'), s = num('bsh-s'), ab = num('bsh-ab');
    if (!ok(n) || n < 1) return leer('bsh');
    s = ok(s) && s >= 1 ? Math.floor(s) : 1; ab = ok(ab) && ab >= 0 ? ab : 0;
    var je = Math.max(1, Math.ceil(n * q / 100)), ges = Math.ceil(je * s * (1 + ab / 100));
    var items = [t('bsh_i1', { je: je, q: q, n: f(n, 0) }), t('bsh_i2', { s: s, x: je * s }), t('bsh_i3', { ab: f(ab, 0), ges: ges }),
      q > 5 ? t('bsh_i4b', { q: q }) : t('bsh_i4a'), t('bsh_i5')];
    out('bsh', String(ges), t('bsh_label'), 'info', t('bsh_pill', { je: je }), items);
  };

  /* 6. Lärmexposition */
  C.laerm = function () {
    var r = rows('laerm', ['l', 't']), sum = 0, T = 0, tage = num('laerm-tage'), i;
    for (i = 0; i < r.length; i++) if (ok(r[i].l) && ok(r[i].t) && r[i].t > 0) { sum += r[i].t * Math.pow(10, r[i].l / 10); T += r[i].t; }
    if (sum <= 0) return leer('laerm');
    var L = Math.round(100 * Math.log10(sum / 8)) / 10;
    tage = ok(tage) && tage > 0 ? tage : 5;
    var Lw = L + 10 * Math.log10(tage / 5);
    var st, txt, m;
    if (L >= 85) { st = 'bad'; txt = t('laerm_pill_hi'); m = t('laerm_m_hi'); }
    else if (L > 80) { st = 'warn'; txt = t('laerm_pill_mid'); m = t('laerm_m_mid'); }
    else { st = 'ok'; txt = t('laerm_pill_ok'); m = t('laerm_m_ok'); }
    var items = [m, t('laerm_dur', { t: f(T, 2) })];
    if (T > 12) items.push(t('laerm_durw'));
    items.push(t('laerm_week', { d: f(tage, 0), l: f(Lw, 1) }), t('laerm_vals'), t('laerm_hp'));
    out('laerm', f(L, 1) + ' dB(A)', t('laerm_label'), st, txt, items);
  };

  /* 7. Hand-Arm-Vibration */
  C.vibha = function () {
    var r = rows('vibha', ['a', 't']), sum = 0, i;
    for (i = 0; i < r.length; i++) if (ok(r[i].a) && ok(r[i].t) && r[i].t > 0) sum += r[i].a * r[i].a * r[i].t;
    if (sum <= 0) return leer('vibha');
    var A = Math.round(Math.sqrt(sum / 8) * 100) / 100, st, txt, m;
    if (A > 5) { st = 'bad'; txt = t('vib_pill_limit'); m = t('vib_m_limit'); }
    else if (A > 2.5) { st = 'warn'; txt = t('vib_pill_action'); m = t('vibha_m_action'); }
    else { st = 'ok'; txt = t('vib_pill_ok'); m = t('vibha_m_ok'); }
    out('vibha', f(A, 2) + ' m/s²', t('vibha_label'), st, txt, [m, t('vibha_i1'), t('vibha_i2'), t('vibha_i3')]);
  };

  /* 8. Ganzkörper-Vibration */
  C.vibgk = function () {
    var r = rows('vibgk', ['x', 'y', 'z', 't']), sx = 0, sy = 0, sz = 0, i, any = false;
    for (i = 0; i < r.length; i++) if (ok(r[i].t) && r[i].t > 0) {
      if (ok(r[i].x)) { sx += r[i].x * r[i].x * r[i].t; any = true; }
      if (ok(r[i].y)) { sy += r[i].y * r[i].y * r[i].t; any = true; }
      if (ok(r[i].z)) { sz += r[i].z * r[i].z * r[i].t; any = true; }
    }
    if (!any || (sx + sy + sz) <= 0) return leer('vibgk');
    var rd = function (x) { return Math.round(x * 100) / 100; };
    var Ax = rd(1.4 * Math.sqrt(sx / 8)), Ay = rd(1.4 * Math.sqrt(sy / 8)), Az = rd(Math.sqrt(sz / 8)), A = Math.max(Ax, Ay, Az);
    var grenz = Ax > 1.15 || Ay > 1.15 || Az > 0.8, st, txt, m;
    if (grenz) { st = 'bad'; txt = t('vib_pill_limit'); m = t('vib_m_limit'); }
    else if (A > 0.5) { st = 'warn'; txt = t('vib_pill_action'); m = t('vibgk_m_action'); }
    else { st = 'ok'; txt = t('vib_pill_ok'); m = t('vibgk_m_ok'); }
    out('vibgk', f(A, 2) + ' m/s²', t('vibgk_label'), st, txt, [m,
      '<span dir="ltr">A<sub>x</sub>(8) = ' + f(Ax, 2) + ' m/s², A<sub>y</sub>(8) = ' + f(Ay, 2) + ' m/s², A<sub>z</sub>(8) = ' + f(Az, 2) + ' m/s²</span>',
      t('vibgk_i1'), t('vibgk_i2')]);
  };

  /* 9. Hitze am Arbeitsplatz */
  C.hitze = function () {
    var T0 = num('hitze-t'), rh = num('hitze-rh');
    if (!ok(T0)) return leer('hitze');
    var st, txt, m;
    if (T0 > 35) { st = 'bad'; txt = t('hitze_pill35'); m = t('hitze_m35'); }
    else if (T0 > 30) { st = 'bad'; txt = t('hitze_pill30'); m = t('hitze_m30'); }
    else if (T0 > 26) { st = 'warn'; txt = t('hitze_pill26'); m = t('hitze_m26'); }
    else { st = 'ok'; txt = t('hitze_pill_ok'); m = t('hitze_m_ok'); }
    var items = [m];
    if (T0 > 26) items.push(t('hitze_health'));
    if (ok(rh) && rh > 0 && rh <= 100) {
      if (T0 >= 27 && rh >= 40) {
        var T = T0 * 9 / 5 + 32, R = rh;
        var HI = -42.379 + 2.04901523 * T + 10.14333127 * R - 0.22475541 * T * R - 0.00683783 * T * T - 0.05481717 * R * R + 0.00122874 * T * T * R + 0.00085282 * T * R * R - 0.00000199 * T * T * R * R;
        items.push(t('hitze_hi', { rh: f(rh, 0), hi: f((HI - 32) * 5 / 9, 1) }));
      } else items.push(t('hitze_hi_na'));
    }
    items.push(t('hitze_note'));
    out('hitze', f(T0, 1) + ' °C', t('hitze_label'), st, txt, items);
  };

  /* 10. Taupunkt und Schimmelrisiko */
  function tauT(tt, rh, ziel) { var a = 17.62, b = 243.12, g = Math.log(rh / ziel) + a * tt / (b + tt); return b * g / (a - g); }
  function es(tt) { return 6.112 * Math.exp(17.62 * tt / (243.12 + tt)); }
  C.tau = function () {
    var T0 = num('tau-t'), rh = num('tau-rh'), ts = num('tau-ts');
    if (!ok(T0) || !ok(rh) || rh <= 0 || rh > 100) return leer('tau');
    var td = tauT(T0, rh, 100), t80 = tauT(T0, rh, 80), st = 'info', txt = t('tau_pill'),
      items = [t('tau_i1', { t: f(t80, 1) }), t('tau_i2', { e: f(es(T0) * rh / 100, 1) })];
    if (ok(ts)) {
      var rhs = Math.min(100, es(T0) * rh / es(ts));
      if (ts <= td) { st = 'bad'; txt = t('tau_pill_bad'); items.push(t('tau_bad', { ts: f(ts, 1) })); }
      else if (ts <= t80) { st = 'warn'; txt = t('tau_pill_warn'); items.push(t('tau_warn', { rh: f(rhs, 0) })); }
      else { st = 'ok'; txt = t('tau_pill_ok'); items.push(t('tau_okmsg', { rh: f(rhs, 0) })); }
    } else items.push(t('tau_hint'));
    items.push(t('tau_note'));
    out('tau', f(td, 1) + ' °C', t('tau_label'), st, txt, items);
  };

  /* 11. ADR 1000-Punkte-Regel */
  C.adr = function () {
    var k0 = chk('adr-k0'), a = num('adr-k1'), b = num('adr-k1s'), c = num('adr-k2'), d = num('adr-k3'), e = num('adr-k4');
    a = ok(a) ? a : 0; b = ok(b) ? b : 0; c = ok(c) ? c : 0; d = ok(d) ? d : 0; e = ok(e) ? e : 0;
    if (!k0 && a + b + c + d + e <= 0) return leer('adr');
    var p = a * 50 + b * 20 + c * 3 + d * 1, st, txt, items = [t('adr_k', { k: 1, a: f(a, 1), fak: 50, x: f(a * 50, 0) })];
    if (b) items.push(t('adr_k', { k: 1, a: f(b, 1), fak: 20, x: f(b * 20, 0) }));
    items.push(t('adr_k', { k: 2, a: f(c, 1), fak: 3, x: f(c * 3, 0) }), t('adr_k', { k: 3, a: f(d, 1), fak: 1, x: f(d, 0) }), t('adr_k4'));
    if (k0) { st = 'bad'; txt = t('adr_pill_no'); items.unshift(t('adr_m0')); }
    else if (p > 1000) { st = 'bad'; txt = t('adr_pill_over'); items.unshift(t('adr_m_over')); }
    else { st = 'ok'; txt = t('adr_pill_ok'); items.unshift(t('adr_m_ok')); }
    items.push(t('adr_units'));
    out('adr', f(p, 0), t('adr_label'), st, txt, items);
  };

  /* 12. Zurrmittel (Niederzurren) */
  C.zurr = function () {
    var m = num('zurr-m'), mu = num('zurr-mu'), al = num('zurr-al'), stf = num('zurr-stf'), form = chk('zurr-form');
    if (!ok(m) || m <= 0 || !ok(al) || !ok(stf) || stf <= 0) return leer('zurr');
    if (al < 30 || al > 90) return leer('zurr', t('zurr_err'));
    var g = 9.81, nenner = 2 * mu * Math.sin(al * Math.PI / 180) * stf * 10;
    var nv = Math.max(0, (0.8 - mu) * m * g * 1.25 / nenner), ns = Math.max(0, (0.5 - mu) * m * g * 1.1 / nenner);
    var roh = form ? ns : Math.max(nv, ns), n = Math.max(2, Math.ceil(roh - 1e-9));
    var items = [t(form ? 'zurr_i1f' : 'zurr_i1', { v: f(nv, 2) }), t('zurr_i2', { v: f(ns, 2) }), t('zurr_i3'),
      t('zurr_i4', { stf: f(stf, 0), al: f(al, 0), mu: f(mu, 2) }), t('zurr_i5')];
    if (roh > 8) items.push(t('zurr_i6'));
    out('zurr', String(n), t('zurr_label'), n > 8 ? 'warn' : 'info', t('zurr_pill'), items);
  };

  /* 13. Schreibtischhöhe */
  C.tisch = function () {
    var h = num('tisch-h');
    if (!ok(h) || h < 120 || h > 220) return leer('tisch', t('tisch_err'));
    var sitz = h * 0.26, ts = h * 0.42, st = h * 0.63;
    out('tisch', t('tisch_big', { a: f(ts - 2, 0), b: f(ts + 2, 0) }), t('tisch_label'), 'info', t('tisch_pill'), [
      t('tisch_i1', { a: f(sitz - 2, 0), b: f(sitz + 2, 0) }), t('tisch_i2', { a: f(st - 3, 0), b: f(st + 3, 0) }), t('tisch_i3'), t('tisch_i4')]);
  };

  /* Bedienung: Rechner auswählen und anzeigen */
  var panels = [].slice.call(document.querySelectorAll('.calc')), bereich = document.getElementById('rechner');
  function zeige(id, scroll) {
    var gefunden = false;
    panels.forEach(function (p) { var an = p.id === 'r-' + id; p.hidden = !an; if (an) gefunden = true; });
    if (bereich) bereich.hidden = !gefunden;
    if (gefunden) {
      if (C[id]) C[id]();
      if (scroll) bereich.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return gefunden;
  }
  panels.forEach(function (p) {
    var id = p.id.slice(2);
    p.addEventListener('input', function () { if (C[id]) C[id](); });
    p.addEventListener('change', function () { if (C[id]) C[id](); });
    p.addEventListener('submit', function (e) { e.preventDefault(); });
  });
  function ausHash(scroll) {
    var m = /^#r-([a-z0-9]+)$/.exec(location.hash);
    if (m) zeige(m[1], scroll); else zeige('', false);
  }
  window.addEventListener('hashchange', function () { ausHash(true); });
  ausHash(true);

  /* Kategorien filtern */
  var chips = [].slice.call(document.querySelectorAll('#rkats .chip')), karten = [].slice.call(document.querySelectorAll('#auswahl .rcard'));
  function filter(k) {
    chips.forEach(function (c) { c.classList.toggle('active', c.dataset.kat === k); });
    karten.forEach(function (c) { c.hidden = !(k === 'alle' || c.dataset.kat === k); });
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { filter(c.dataset.kat); }); });
  var km = /[?&]kat=(\d)/.exec(location.search);
  if (km && chips[+km[1]]) filter(chips[+km[1]].dataset.kat);
})();
