var P = require('./carregar.js');
function cena(def, vento, puxar, seg, forca) {
  var m = new P.Mundo({ vento: { vel: vento, dir: 0, rajada: 0.3, seed: 5 } });
  var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), mao: [0, 1.5, 0], metros: 80, pipa: def });
  c.puxaDir = [0, 0, -1]; c.puxaForca = forca || 2.0;
  var minA = 1e9, maxA = 0, dive = 0, altAntes = 0, vm = 0, Tm = 0, es = 0, ne = 0;
  for (var k = 0; k < 240 * seg; k++) {
    if (puxar && m.t > 10 && Math.floor(m.t) % 6 === 4 && m.t - Math.floor(m.t) < 0.005) { c.entrada.puxao = true; altAntes = c.pipa.p[1]; }
    m.passoFixo(m.dtFixo);
    if (altAntes && m.t - Math.floor(m.t) < 2.5) dive = Math.max(dive, altAntes - c.pipa.p[1]);
    if (m.t > 3) { minA = Math.min(minA, c.pipa.p[1]); maxA = Math.max(maxA, c.pipa.p[1]); es += c.telemetria().elev; ne++; }
    vm = Math.max(vm, Math.hypot(c.pipa.v[0], c.pipa.v[1], c.pipa.v[2])); Tm = Math.max(Tm, c.ultimaTensaoPipa);
  }
  return { minA: minA, maxA: maxA, dive: dive, vm: vm, Tm: Tm, elev: es / ne * 57.3, cut: m.eventos.length > 0 };
}
[0.12, 0.15, 0.18, 0.21, 0.24].forEach(function (cd0) { [0.18, 0.28].forEach(function (kInd) {
  var def = JSON.parse(JSON.stringify(P.Pipas.teste)); def.cd0 = cd0; def.kInd = kInd; def.cabresto = [0, 0.08, 0.20]; def.rabiola.S = 0.022;
  var a = cena(def, 6, false, 45), b = cena(def, 6, true, 45, 3.0), c2 = cena(def, 4, true, 45, 3.0), d2 = cena(def, 8, true, 45, 3.0);
  console.log('cd0 ' + cd0 + ' kInd ' + kInd, '| parada v6 alt', a.minA.toFixed(0) + '..' + a.maxA.toFixed(0), 'elev' + a.elev.toFixed(0) + '°', '| puxão: mergulho', b.dive.toFixed(0), 'alt', b.minA.toFixed(0) + '..' + b.maxA.toFixed(0), '| v4 alt', c2.minA.toFixed(0) + '..' + c2.maxA.toFixed(0), '| v8 alt', d2.minA.toFixed(0) + '..' + d2.maxA.toFixed(0), 'T' + d2.Tm.toFixed(0), d2.cut ? 'CORTOU' : '');
}); });
