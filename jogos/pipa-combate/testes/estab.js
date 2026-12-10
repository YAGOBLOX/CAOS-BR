var P = require('./carregar.js');
function idle(S, vento, rajada, seg) {
  var def = JSON.parse(JSON.stringify(P.Pipas.teste)); def.rabiola.S = S;
  var m = new P.Mundo({ vento: { vel: vento, dir: 0, rajada: rajada, seed: 5 } });
  var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), mao: [0, 1.5, 0], metros: 80, pipa: def });
  var minA = 1e9, maxA = 0, vm = 0, quedas = 0, esta = c.estado, ok = true, Tm = 0, rompeu = false;
  for (var k = 0; k < 240 * seg; k++) {
    m.passoFixo(m.dtFixo);
    if (m.t > 3) { minA = Math.min(minA, c.pipa.p[1]); maxA = Math.max(maxA, c.pipa.p[1]); }
    vm = Math.max(vm, Math.hypot(c.pipa.v[0], c.pipa.v[1], c.pipa.v[2])); Tm = Math.max(Tm, c.ultimaTensaoPipa);
    if (c.estado === 'caida' && esta !== 'caida') quedas++; esta = c.estado;
    if (!isFinite(c.pipa.p[0])) { ok = false; break; }
  }
  console.log('rabiola S=' + S, 'vento', vento, 'raj', rajada, '→ alt', minA.toFixed(0) + '..' + maxA.toFixed(0), 'vmax', vm.toFixed(1), 'Tmax', Tm.toFixed(0), 'quedas', quedas, ok ? '' : 'NaN', c.estado, m.eventos.length ? 'CORTOU' : '');
}
[0, 0.006, 0.010, 0.016].forEach(function (S) { idle(S, 7, 0.3, 60); });
[0.010].forEach(function (S) { idle(S, 3.5, 0.3, 60); idle(S, 11, 0.5, 60); });
