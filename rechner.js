/* Fachrechner Sicherheitsingenieur Omari.
   Alle Berechnungen laufen ausschließlich im Browser. Es werden keine Eingaben übertragen oder gespeichert. */
(function () {
  'use strict';

  function num(id) {
    var e = document.getElementById(id);
    if (!e) return NaN;
    var s = String(e.value).replace(',', '.').trim();
    return s === '' ? NaN : parseFloat(s);
  }
  function val(id) { var e = document.getElementById(id); return e ? e.value : ''; }
  function chk(id) { var e = document.getElementById(id); return !!(e && e.checked); }
  function f(x, d) { return x.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function ok(x) { return typeof x === 'number' && isFinite(x); }

  /* Ergebnis ausgeben: big = Hauptwert, label = Bezeichnung, st = ok|warn|bad|info, stText, items = Liste */
  function out(id, big, label, st, stText, items) {
    var o = document.getElementById('o-' + id);
    if (!o) return;
    var h = '<div class="res-top"><div><div class="res-big">' + big + '</div><div class="res-label">' + label + '</div></div>';
    if (stText) h += '<span class="pill ' + st + '">' + stText + '</span>';
    h += '</div>';
    if (items && items.length) h += '<ul class="res-list"><li>' + items.join('</li><li>') + '</li></ul>';
    o.innerHTML = h;
  }
  function leer(id, text) {
    var o = document.getElementById('o-' + id);
    if (o) o.innerHTML = '<p class="res-empty">' + (text || 'Bitte Werte eingeben. Das Ergebnis erscheint sofort.') + '</p>';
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
    var items = [
      'Anrechenbare Beschäftigte: <b>' + f(n, 2) + '</b> (Teilzeit bis 20 Std. zu 0,5 und bis 30 Std. zu 0,75)',
      'Betreuungsgruppe ' + g + ': ' + f(fak, 1) + ' Std. pro Jahr je Beschäftigtem',
      'Mindestanteil Betriebsärztin/Betriebsarzt: <b>' + f(min, 1) + ' Std.</b> pro Jahr',
      'Mindestanteil Fachkraft für Arbeitssicherheit: <b>' + f(min, 1) + ' Std.</b> pro Jahr',
      'Frei aufteilbar zwischen beiden: ' + f(frei, 1) + ' Std. pro Jahr',
      'Hinzu kommt die betriebsspezifische Betreuung. Ihr Umfang wird im Betrieb ermittelt und ist hier nicht enthalten.'
    ];
    if (n <= 20) items.push('Bei bis zu 20 Beschäftigten kommen je nach Unfallversicherungsträger auch die Betreuungsmodelle für Kleinbetriebe in Frage.');
    out('v2', f(h, 1) + ' Std.', 'Grundbetreuung pro Jahr (Betriebsarzt und Fachkraft für Arbeitssicherheit zusammen)', 'info', 'Regelbetreuung', items);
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
    if (n <= s1) kasten = '1 kleiner Verbandkasten (DIN 13157)';
    else if (n <= s2) kasten = '1 großer Verbandkasten (DIN 13169)';
    else kasten = (1 + Math.ceil((n - s2) / step)) + ' große Verbandkästen (DIN 13169)';
    var raum, san;
    if (art === 'baustelle') { raum = n > 50; san = n > 100; }
    else { raum = n > 1000 || (n > 100 && gef); san = n > 1500 || (n > 250 && gef); }
    var items = [
      eh === 0 ? 'Bei nur einer anwesenden Person ist kein Ersthelfer vorgeschrieben. Die Erste Hilfe muss trotzdem organisiert sein.'
        : (n <= 20 ? 'Bei 2 bis 20 anwesenden Versicherten: 1 Ersthelfer' : 'Mehr als 20 anwesende Versicherte: ' + (q * 100) + ' % davon, aufgerundet'),
      'Verbandmaterial: <b>' + kasten + '</b>. Zwei kleine Verbandkästen ersetzen einen großen.',
      'Erste-Hilfe-Raum: <b>' + (raum ? 'erforderlich' : 'nach diesen Angaben nicht vorgeschrieben') + '</b>',
      'Betriebssanitäter: <b>' + (san ? 'erforderlich' : 'nach diesen Angaben nicht vorgeschrieben') + '</b>',
      'Planen Sie Urlaub, Krankheit, Schichten und Außendienst ein. Die Mindestzahl muss zu jeder Zeit anwesend sein.'
    ];
    out('eh', eh + ' Ersthelfer', 'Mindestzahl gleichzeitig anwesender Ersthelferinnen und Ersthelfer', 'info', 'DGUV Vorschrift 1', items);
  };

  /* 3. Arbeitszeit, Pausen, Ruhezeit */
  function zeit(id) { var m = /^(\d{1,2}):(\d{2})$/.exec(val(id)); return m ? (+m[1]) * 60 + (+m[2]) : NaN; }
  function hm(min) { var h = Math.floor(min / 60), m = Math.round(min - h * 60); return h + ' Std. ' + (m < 10 ? '0' : '') + m + ' Min.'; }
  C.az = function () {
    var a = zeit('az-beginn'), e = zeit('az-ende'), p = num('az-pause'), nx = zeit('az-next');
    if (!ok(a) || !ok(e)) return leer('az');
    p = ok(p) && p > 0 ? p : 0;
    var brutto = e - a; if (brutto <= 0) brutto += 1440;
    var netto = brutto - p;
    if (netto <= 0) return leer('az', 'Die Pause ist länger als die Anwesenheit. Bitte Eingaben prüfen.');
    var soll = netto > 540 ? 45 : (netto > 360 ? 30 : 0);
    var st = 'ok', txt = 'Im Rahmen des ArbZG', items = [];
    items.push('Anwesenheit: ' + hm(brutto) + ', davon Pause: ' + p + ' Min.');
    if (p >= soll) items.push('Ruhepause: ' + (soll ? 'mindestens ' + soll + ' Min. gefordert, eingehalten' : 'bis 6 Stunden Arbeitszeit ist keine Pause vorgeschrieben'));
    else { items.push('Ruhepause: <b>mindestens ' + soll + ' Min. gefordert</b>, eingetragen sind ' + p + ' Min.'); st = 'bad'; txt = 'Pause zu kurz'; }
    if (netto > 600) { items.push('<b>Mehr als 10 Stunden Arbeitszeit</b> sind nach § 3 ArbZG grundsätzlich nicht zulässig.'); st = 'bad'; txt = 'Höchstarbeitszeit überschritten'; }
    else if (netto > 480) { items.push('Mehr als 8 Stunden sind nur zulässig, wenn im Schnitt von 6 Monaten oder 24 Wochen 8 Stunden werktäglich nicht überschritten werden.'); if (st === 'ok') { st = 'warn'; txt = 'Ausgleich erforderlich'; } }
    if (ok(nx)) {
      var ruhe = ((nx - e) % 1440 + 1440) % 1440; if (ruhe === 0) ruhe = 1440;
      if (ruhe >= 660) items.push('Ruhezeit bis zum nächsten Arbeitsbeginn: ' + hm(ruhe) + ', mindestens 11 Stunden eingehalten');
      else { items.push('Ruhezeit bis zum nächsten Arbeitsbeginn: <b>' + hm(ruhe) + '</b>, gefordert sind mindestens 11 Stunden.'); st = 'bad'; if (txt === 'Im Rahmen des ArbZG' || txt === 'Ausgleich erforderlich') txt = 'Ruhezeit zu kurz'; }
    }
    items.push('Pausen müssen im Voraus feststehen und mindestens 15 Min. lang sein. Länger als 6 Stunden am Stück darf niemand ohne Pause arbeiten.');
    out('az', hm(netto), 'Arbeitszeit ohne Pausen', st, txt, items);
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
    var items = [
      'Grundfläche ' + f(A, 0) + ' m²: <b>' + soll + ' Löschmitteleinheiten (LE)</b> als Grundausstattung',
      'Mit ' + n + ' Feuerlöschern zu je ' + le + ' LE (Löschvermögen ' + rating + ') stehen ' + (n * le) + ' LE bereit.',
      'In jedem Geschoss müssen mindestens 6 LE vorhanden sein.' + (g > 1 ? ' Bei ' + g + ' Geschossen also mindestens ' + g + ' Feuerlöscher.' : ''),
      'Der Weg zum nächsten Feuerlöscher darf höchstens 20 m betragen. Dadurch können mehr Geräte nötig sein.',
      'Die Rechnung gilt für normale Brandgefährdung. Bei erhöhter Brandgefährdung sind zusätzliche Maßnahmen nötig.'
    ];
    out('fl', n + ' Feuerlöscher', 'Mindestanzahl bei ' + le + ' LE je Gerät', 'info', soll + ' LE gefordert', items);
  };

  /* 5. Brandschutzhelfer */
  C.bsh = function () {
    var n = num('bsh-n'), q = num('bsh-q'), s = num('bsh-s'), ab = num('bsh-ab');
    if (!ok(n) || n < 1) return leer('bsh');
    s = ok(s) && s >= 1 ? Math.floor(s) : 1; ab = ok(ab) && ab >= 0 ? ab : 0;
    var je = Math.max(1, Math.ceil(n * q / 100)), ges = Math.ceil(je * s * (1 + ab / 100));
    var items = [
      'Gleichzeitig anwesend sein sollten: <b>' + je + '</b> je Schicht (' + q + ' % von ' + f(n, 0) + ', aufgerundet)',
      s > 1 ? 'Bei ' + s + ' Schichten: ' + (je * s) + ' Brandschutzhelfer ohne Reserve' : 'Ein-Schicht-Betrieb',
      'Mit ' + f(ab, 0) + ' % Reserve für Urlaub, Krankheit und Fluktuation: <b>' + ges + '</b> auszubildende Personen',
      q > 5 ? 'Der Wert von ' + q + ' % ist ein Orientierungswert. Die tatsächliche Zahl ergibt sich aus Ihrer Gefährdungsbeurteilung.'
        : '5 % der Beschäftigten reichen nach ASR A2.2 bei normaler Brandgefährdung in der Regel aus.',
      'Mehr Helfer können nötig sein bei erhöhter Brandgefährdung, vielen Besuchern, Personen mit eingeschränkter Mobilität oder weitläufigen Betrieben.'
    ];
    out('bsh', ges + ' Brandschutzhelfer', 'Empfohlene Zahl auszubildender Personen', 'info', je + ' je Schicht', items);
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
    if (L >= 85) { st = 'bad'; txt = 'Oberer Auslösewert erreicht'; m = 'Ab 85 dB(A): Gehörschutz muss getragen werden, Lärmbereiche sind zu kennzeichnen, ein Lärmminderungsprogramm und die Pflichtvorsorge sind erforderlich.'; }
    else if (L > 80) { st = 'warn'; txt = 'Unterer Auslösewert überschritten'; m = 'Über 80 dB(A): Gehörschutz bereitstellen, Beschäftigte unterweisen und arbeitsmedizinische Vorsorge anbieten.'; }
    else { st = 'ok'; txt = 'Unter dem unteren Auslösewert'; m = 'Bis 80 dB(A) sind die Auslösewerte der LärmVibrationsArbSchV eingehalten. Lärm sollte trotzdem so weit wie möglich gemindert werden.'; }
    var items = [m,
      'Erfasste Expositionsdauer: ' + f(T, 2) + ' Std.' + (T > 12 ? ' Bitte Zeiten prüfen.' : ''),
      'Wochen-Lärmexpositionspegel bei ' + f(tage, 0) + ' Arbeitstagen: <b>' + f(Lw, 1) + ' dB(A)</b>',
      'Auslösewerte: unterer 80 dB(A), oberer 85 dB(A). Spitzenschalldruckpegel (135 und 137 dB(C)) sind gesondert zu prüfen.',
      'Unter dem Gehörschutz dürfen 85 dB(A) am Ohr nicht überschritten werden.'];
    out('laerm', f(L, 1) + ' dB(A)', 'Tages-Lärmexpositionspegel L<sub>EX,8h</sub>', st, txt, items);
  };

  /* 7. Hand-Arm-Vibration */
  C.vibha = function () {
    var r = rows('vibha', ['a', 't']), sum = 0, i;
    for (i = 0; i < r.length; i++) if (ok(r[i].a) && ok(r[i].t) && r[i].t > 0) sum += r[i].a * r[i].a * r[i].t;
    if (sum <= 0) return leer('vibha');
    var A = Math.sqrt(sum / 8), st, txt, m;
    if (A > 5) { st = 'bad'; txt = 'Expositionsgrenzwert überschritten'; m = 'Über 5,0 m/s²: Die Exposition muss sofort gesenkt werden.'; }
    else if (A > 2.5) { st = 'warn'; txt = 'Auslösewert überschritten'; m = 'Über 2,5 m/s²: Ein Vibrationsminderungsprogramm ist erforderlich, dazu Unterweisung und arbeitsmedizinische Vorsorge.'; }
    else { st = 'ok'; txt = 'Unter dem Auslösewert'; m = 'Bis 2,5 m/s² ist der Auslösewert eingehalten.'; }
    out('vibha', f(A, 2) + ' m/s²', 'Tages-Vibrationsexpositionswert A(8), Hand-Arm', st, txt, [m,
      'Auslösewert: 2,5 m/s², Expositionsgrenzwert: 5,0 m/s² (§ 9 LärmVibrationsArbSchV)',
      'Einzutragen ist der Schwingungsgesamtwert a<sub>hv</sub> je Tätigkeit, also die Summe der drei frequenzbewerteten Achsen.',
      'Herstellerangaben weichen oft vom realen Einsatz ab. Für die Gefährdungsbeurteilung sind Messwerte oder geprüfte Datenbanken besser.']);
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
    var Ax = 1.4 * Math.sqrt(sx / 8), Ay = 1.4 * Math.sqrt(sy / 8), Az = Math.sqrt(sz / 8), A = Math.max(Ax, Ay, Az);
    var grenz = Ax > 1.15 || Ay > 1.15 || Az > 0.8, st, txt, m;
    if (grenz) { st = 'bad'; txt = 'Expositionsgrenzwert überschritten'; m = 'Die Exposition muss sofort gesenkt werden.'; }
    else if (A > 0.5) { st = 'warn'; txt = 'Auslösewert überschritten'; m = 'Über 0,5 m/s²: Ein Vibrationsminderungsprogramm ist erforderlich, dazu Unterweisung und arbeitsmedizinische Vorsorge.'; }
    else { st = 'ok'; txt = 'Unter dem Auslösewert'; m = 'Bis 0,5 m/s² ist der Auslösewert eingehalten.'; }
    out('vibgk', f(A, 2) + ' m/s²', 'Tages-Vibrationsexpositionswert A(8), höchste Achse', st, txt, [m,
      'A<sub>x</sub>(8) = ' + f(Ax, 2) + ' m/s², A<sub>y</sub>(8) = ' + f(Ay, 2) + ' m/s², A<sub>z</sub>(8) = ' + f(Az, 2) + ' m/s²',
      'Die horizontalen Achsen x und y sind mit dem Faktor 1,4 berücksichtigt.',
      'Auslösewert: 0,5 m/s². Expositionsgrenzwerte: 1,15 m/s² in x- und y-Richtung, 0,8 m/s² in z-Richtung.']);
  };

  /* 9. Hitze am Arbeitsplatz */
  C.hitze = function () {
    var t = num('hitze-t'), rh = num('hitze-rh');
    if (!ok(t)) return leer('hitze');
    var st, txt, m;
    if (t > 35) { st = 'bad'; txt = 'Über 35 °C'; m = 'Ohne Maßnahmen wie bei Hitzearbeit (z. B. Luftduschen, Wasserschleier, Entwärmungsphasen, Hitzeschutzkleidung) ist der Raum für die Dauer der Überschreitung nicht als Arbeitsraum geeignet.'; }
    else if (t > 30) { st = 'bad'; txt = 'Über 30 °C'; m = 'Der Arbeitgeber <b>muss</b> wirksame Maßnahmen ergreifen. Technische und organisatorische Maßnahmen haben Vorrang vor persönlichen.'; }
    else if (t > 26) { st = 'warn'; txt = 'Über 26 °C'; m = 'Der Arbeitgeber <b>soll</b> zusätzliche Maßnahmen ergreifen, z. B. Sonnenschutz, Nachtlüftung, Gleitzeit, Getränke und gelockerte Kleiderregeln.'; }
    else { st = 'ok'; txt = 'Bis 26 °C'; m = 'Die Lufttemperatur liegt im Bereich, den die ASR A3.5 für Arbeitsräume vorsieht.'; }
    var items = [m];
    if (t > 26) items.push('Schon über 26 °C kann eine Gesundheitsgefährdung bestehen, etwa bei schwerer Arbeit, Schutzkleidung oder für Schwangere und gesundheitlich vorbelastete Personen. Das gehört in die Gefährdungsbeurteilung.');
    if (ok(rh) && rh > 0 && rh <= 100) {
      if (t >= 27 && rh >= 40) {
        var T = t * 9 / 5 + 32, R = rh;
        var HI = -42.379 + 2.04901523 * T + 10.14333127 * R - 0.22475541 * T * R - 0.00683783 * T * T - 0.05481717 * R * R + 0.00122874 * T * T * R + 0.00085282 * T * R * R - 0.00000199 * T * T * R * R;
        items.push('Hitzeindex (gefühlte Temperatur im Schatten) bei ' + f(rh, 0) + ' % Luftfeuchte: <b>' + f((HI - 32) * 5 / 9, 1) + ' °C</b>. Der Wert dient nur der Orientierung.');
      } else items.push('Der Hitzeindex wird erst ab 27 °C und 40 % Luftfeuchte berechnet.');
    }
    items.push('Die Stufen gelten für Arbeitsräume, wenn die Außenlufttemperatur über 26 °C liegt. Für Hitzearbeitsplätze gelten eigene Regeln.');
    out('hitze', f(t, 1) + ' °C', 'Lufttemperatur im Arbeitsraum', st, txt, items);
  };

  /* 10. Taupunkt und Schimmelrisiko */
  function tauT(t, rh, ziel) { var a = 17.62, b = 243.12, g = Math.log(rh / ziel) + a * t / (b + t); return b * g / (a - g); }
  function es(t) { return 6.112 * Math.exp(17.62 * t / (243.12 + t)); }
  C.tau = function () {
    var t = num('tau-t'), rh = num('tau-rh'), ts = num('tau-ts');
    if (!ok(t) || !ok(rh) || rh <= 0 || rh > 100) return leer('tau');
    var td = tauT(t, rh, 100), t80 = tauT(t, rh, 80), st = 'info', txt = 'Taupunkt', items = [
      'Kritische Oberflächentemperatur für Schimmel (80 % Feuchte an der Oberfläche): <b>' + f(t80, 1) + ' °C</b>',
      'Wasserdampfdruck der Raumluft: ' + f(es(t) * rh / 100, 1) + ' hPa'];
    if (ok(ts)) {
      var rhs = Math.min(100, es(t) * rh / es(ts));
      if (ts <= td) { st = 'bad'; txt = 'Tauwasser'; items.push('Die Oberfläche ist mit ' + f(ts, 1) + ' °C kälter als der Taupunkt. <b>Es fällt Tauwasser aus.</b>'); }
      else if (ts <= t80) { st = 'warn'; txt = 'Schimmelrisiko'; items.push('An der Oberfläche herrschen rund ' + f(rhs, 0) + ' % Feuchte. Hält das über mehrere Tage an, <b>kann Schimmel wachsen</b>.'); }
      else { st = 'ok'; txt = 'Unkritisch'; items.push('An der Oberfläche herrschen rund ' + f(rhs, 0) + ' % Feuchte. Das liegt unter der kritischen Marke von 80 %.'); }
    } else items.push('Tragen Sie eine gemessene Oberflächentemperatur ein, z. B. in einer Raumecke, um das Schimmelrisiko einzuordnen.');
    items.push('Berechnung mit der Magnus-Formel. Sie ersetzt keine bauphysikalische Untersuchung.');
    out('tau', f(td, 1) + ' °C', 'Taupunkttemperatur', st, txt, items);
  };

  /* 11. ADR 1000-Punkte-Regel */
  C.adr = function () {
    var k0 = chk('adr-k0'), a = num('adr-k1'), b = num('adr-k1s'), c = num('adr-k2'), d = num('adr-k3'), e = num('adr-k4');
    a = ok(a) ? a : 0; b = ok(b) ? b : 0; c = ok(c) ? c : 0; d = ok(d) ? d : 0; e = ok(e) ? e : 0;
    if (!k0 && a + b + c + d + e <= 0) return leer('adr');
    var p = a * 50 + b * 20 + c * 3 + d * 1, st, txt, items = [
      'Kategorie 1: ' + f(a, 1) + ' × 50 = ' + f(a * 50, 0) + (b ? ' und ' + f(b, 1) + ' × 20 = ' + f(b * 20, 0) : ''),
      'Kategorie 2: ' + f(c, 1) + ' × 3 = ' + f(c * 3, 0),
      'Kategorie 3: ' + f(d, 1) + ' × 1 = ' + f(d, 0),
      'Kategorie 4: unbegrenzt, zählt nicht mit'];
    if (k0) { st = 'bad'; txt = 'Freistellung nicht möglich'; items.unshift('Güter der <b>Beförderungskategorie 0</b> dürfen nicht nach 1.1.3.6 ADR freigestellt befördert werden.'); }
    else if (p > 1000) { st = 'bad'; txt = 'Über 1000 Punkte'; items.unshift('Die Freistellung nach 1.1.3.6 ADR greift nicht. Es gelten die vollen Vorschriften, z. B. ADR-Schulungsbescheinigung, orangefarbene Tafeln und Ausrüstung.'); }
    else { st = 'ok'; txt = 'Bis 1000 Punkte'; items.unshift('Die Freistellung nach 1.1.3.6 ADR ist möglich. Es bleiben Pflichten, z. B. Beförderungspapier, 2-kg-Feuerlöscher, Unterweisung nach Kapitel 1.3, zugelassene Verpackung, Kennzeichnung und Ladungssicherung.'); }
    items.push('Menge je nach Gut: Liter bei Flüssigkeiten, kg Nettomasse bei festen Stoffen und verflüssigten Gasen, kg Bruttomasse bei Gegenständen, Liter Fassungsraum bei verdichteten Gasen.');
    out('adr', f(p, 0) + ' Punkte', 'Summe nach 1.1.3.6.4 ADR', st, txt, items);
  };

  /* 12. Zurrmittel (Niederzurren) */
  C.zurr = function () {
    var m = num('zurr-m'), mu = num('zurr-mu'), al = num('zurr-al'), stf = num('zurr-stf'), form = chk('zurr-form');
    if (!ok(m) || m <= 0 || !ok(al) || !ok(stf) || stf <= 0) return leer('zurr');
    if (al < 30 || al > 90) return leer('zurr', 'Der Zurrwinkel muss zwischen 30° und 90° liegen. Unter 30° ist Niederzurren kaum noch wirksam.');
    var g = 9.81, nenner = 2 * mu * Math.sin(al * Math.PI / 180) * stf * 10;
    var nv = Math.max(0, (0.8 - mu) * m * g * 1.25 / nenner), ns = Math.max(0, (0.5 - mu) * m * g * 1.1 / nenner);
    var roh = form ? ns : Math.max(nv, ns), n = Math.max(2, Math.ceil(roh - 1e-9));
    var items = [
      'Nach vorn (0,8 g, Sicherheitsfaktor 1,25): rechnerisch ' + f(nv, 2) + (form ? ', durch Formschluss abgedeckt' : ''),
      'Zur Seite und nach hinten (0,5 g, Sicherheitsfaktor 1,1): rechnerisch ' + f(ns, 2),
      'Für eine freistehende Ladung sind mindestens 2 Zurrmittel anzusetzen.',
      'Vorspannkraft S<sub>TF</sub> ' + f(stf, 0) + ' daN je Zurrmittel, Zurrwinkel ' + f(al, 0) + '°, Gleitreibbeiwert μ = ' + f(mu, 2),
      'Berechnet wird nur das Rutschen. Kippgefährdete Ladung, Direktzurren und die Festigkeit der Zurrpunkte sind gesondert zu prüfen.'];
    if (roh > 8) items.push('Bei so vielen Zurrmitteln sind rutschhemmende Matten oder Formschluss meist die bessere Lösung.');
    out('zurr', n + ' Zurrmittel', 'Mindestanzahl beim Niederzurren', n > 8 ? 'warn' : 'info', 'DIN EN 12195-1', items);
  };

  /* 13. Schreibtischhöhe */
  C.tisch = function () {
    var h = num('tisch-h');
    if (!ok(h) || h < 120 || h > 220) return leer('tisch', 'Bitte eine Körpergröße zwischen 120 und 220 cm eingeben.');
    var sitz = h * 0.26, ts = h * 0.42, st = h * 0.63;
    out('tisch', f(ts - 2, 0) + ' bis ' + f(ts + 2, 0) + ' cm', 'Empfohlene Tischhöhe im Sitzen', 'info', 'Orientierungswert', [
      'Sitzhöhe: etwa <b>' + f(sitz - 2, 0) + ' bis ' + f(sitz + 2, 0) + ' cm</b>. Die Füße stehen flach, Ober- und Unterschenkel bilden rund 90°.',
      'Tischhöhe im Stehen: etwa <b>' + f(st - 3, 0) + ' bis ' + f(st + 3, 0) + ' cm</b>',
      'Die Unterarme liegen locker auf, Ober- und Unterarm bilden einen Winkel von 90° oder etwas mehr.',
      'Die Werte sind Faustformeln. Körperproportionen und Schuhe verändern das Ergebnis, bitte am Arbeitsplatz fein einstellen.']);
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
