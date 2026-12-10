var P = require('./carregar.js');
function cena(S, vento, rajada, puxar, seg) {
  var def = JSON.parse(JSON.stringify(P.Pipas.teste)); def.rabiola.S = S;
  var m = new P.Mundo({ vento: { vel: vento, dir: 0, rajada: rajada, seed: 5 } });
  var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), mao: [0, 1.5, 0], metros: 80, pipa: def });
  c.puxaDir = [0, 0, -1];
  var minA = 1e9, maxA = 0, Tm = 0, vm = 0, dive = 0, altAntes = 0, ok = true, pulls = 0;
  for (var k = 0; k < 240 * seg; k++) {
    if (puxar && m.t > 10 && Math.floor(m.t) % 6 === 4 && m.t - Math.floor(m.t) < 0.005) { c.entrada.puxao = true; pulls++; altAntes = c.pipa.p[1]; }
    m.passoFixo(m.dtFixo);
    if (altAntes && m.t - Math.floor(m.t) < 2) dive = Math.max(dive, altAntes - c.pipa.p[1]);
    if (m.t > 3) { minA = Math.min(minA, c.pipa.p[1]); maxA = Math.max(maxA, c.pipa.p[1]); }
    Tm = Math.max(Tm, c.ultimaTensaoPipa); vm = Math.max(vm, Math.hypot(c.pipa.v[0], c.pipa.v[1], c.pipa.v[2]));
    if (!isFinite(c.pipa.p[0])) { ok = false; break; }
  }
  console.log('S', S, 'v', vento, 'raj', rajada, puxar ? 'COM puxões(' + pulls + ')' : 'parada', '→ alt', minA.toFixed(0) + '..' + maxA.toFixed(0), 'mergulho máx', dive.toFixed(0) + 'm', 'vmax', vm.toFixed(1), 'Tmax', Tm.toFixed(0), c.estado, m.eventos.length ? 'CORTOU(' + m.eventos[0].causa + ')' : '');
}
[0.012, 0.014, 0.016, 0.020].forEach(function (S) {
  cena(S, 7, 0.3, false, 60); cena(S, 7, 0.3, true, 60);
});
cena(0.014, 4, 0.3, true, 60); cena(0.014, 10, 0.4, true, 60);
