var P = require('./carregar.js');
var vel = +process.argv[2] || 7, pote = process.argv[3] || 'vera-cruz-10', seg = +process.argv[4] || 30;
var m = new P.Mundo({ vento: { vel: vel, dir: 0, rajada: +process.argv[5] || 0.2, seed: 3 } });
var c = new P.Combatente(m, { pote: P.Linhas.por(pote), mao: [0, 1.5, 0], metros: 80 });
var t0 = Date.now();
for (var k = 0; k < 240 * seg; k++) {
  m.passoFixo(m.dtFixo);
  if (k % 120 === 0) {
    var t = c.telemetria(), p = c.pipa.p;
    console.log('t', m.t.toFixed(1).padStart(4), 'pos', p.map(function (x) { return x.toFixed(1); }).join(','), 'alt', t.altura.toFixed(1), 'dist', t.dist.toFixed(1), 'elev', (t.elev * 57.3).toFixed(0) + '°', 'vel', t.vel.toFixed(1), 'T', t.tensao.toFixed(1) + 'N', 'AoA', (t.alfa * 57.3).toFixed(0) + '°', 'w', c.pipa.w.map(function (x) { return x.toFixed(1); }).join(','), c.estado);
  }
  if (!isFinite(c.pipa.p[0])) { console.log('NaN em', m.t); break; }
}
console.log('ms', Date.now() - t0);
