var P = require('./carregar.js');
function cena(def, vento, puxar, seg) {
  var m = new P.Mundo({ vento: { vel: vento, dir: 0, rajada: 0.3, seed: 5 } });
  var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), mao: [0, 1.5, 0], metros: 80, pipa: def });
  c.puxaDir = [0, 0, -1];
  var minA = 1e9, maxA = 0, dive = 0, altAntes = 0, vm = 0, Tm = 0, elevSum = 0, nE = 0, ok = true;
  for (var k = 0; k < 240 * seg; k++) {
    if (puxar && m.t > 10 && Math.floor(m.t) % 6 === 4 && m.t - Math.floor(m.t) < 0.005) { c.entrada.puxao = true; altAntes = c.pipa.p[1]; }
    m.passoFixo(m.dtFixo);
    if (altAntes && m.t - Math.floor(m.t) < 2) dive = Math.max(dive, altAntes - c.pipa.p[1]);
    if (m.t > 3) { minA = Math.min(minA, c.pipa.p[1]); maxA = Math.max(maxA, c.pipa.p[1]); var t = c.telemetria(); elevSum += t.elev; nE++; }
    vm = Math.max(vm, Math.hypot(c.pipa.v[0], c.pipa.v[1], c.pipa.v[2])); Tm = Math.max(Tm, c.ultimaTensaoPipa);
    if (!isFinite(c.pipa.p[0])) { ok = false; break; }
  }
  return { minA: minA, maxA: maxA, dive: dive, vm: vm, Tm: Tm, elev: elevSum / Math.max(1, nE) * 57.3, cut: m.eventos.length > 0, ok: ok, fim: c.estado };
}
var linhas = [];
[0.04, 0.06, 0.08].forEach(function (cy) { [0.14, 0.20, 0.26].forEach(function (cz) { [0.016, 0.022].forEach(function (S) {
  var def = JSON.parse(JSON.stringify(P.Pipas.teste)); def.cabresto = [0, cy, cz]; def.rabiola.S = S;
  var a = cena(def, 7, false, 45), b = cena(def, 7, true, 45), c2 = cena(def, 11, true, 45);
  var bom = a.minA > 8 && !a.cut && !b.cut && !c2.cut && b.minA > 3 && b.dive > 6;
  console.log((bom ? '★ ' : '  ') + 'cab y' + cy + ' z' + cz + ' S' + S, '| parada alt', a.minA.toFixed(0) + '..' + a.maxA.toFixed(0), 'elev', a.elev.toFixed(0) + '° vmax' + a.vm.toFixed(0), '| puxões: mergulho', b.dive.toFixed(0) + 'm alt', b.minA.toFixed(0) + '..' + b.maxA.toFixed(0), b.cut ? 'CORTOU' : '', '| vento11 alt', c2.minA.toFixed(0) + '..' + c2.maxA.toFixed(0), 'Tmax' + c2.Tm.toFixed(0), c2.cut ? 'CORTOU' : '');
}); }); });
