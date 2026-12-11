/* Voo de cada pipa: estabilidade, elevação, tração e resposta ao puxão. node testes/pipas.js [vento] */
var P = require('./carregar.js');
var vento = +process.argv[2] || 6;
P.Pipas.lista.forEach(function (def) {
  var m = new P.Mundo({ vento: { vel: vento, dir: 0, rajada: 0.25, seed: 3 } });
  var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), pipa: def, mao: [0, 1.5, 0], metros: 80 });
  var soma = { e: 0, v: 0, T: 0, n: 0 }, tmax = 0, ok = true, hmin = 1e9, subida = 0;
  for (var k = 0; k < 240 * 40; k++) {
    m.passoFixo(m.dtFixo);
    if (!isFinite(c.pipa.p[0])) { ok = false; break; }
    if (m.t > 10 && k % 24 === 0) { var t = c.telemetria(); soma.e += t.elev; soma.v += t.vel; soma.T += t.tensao; soma.n++; tmax = Math.max(tmax, t.tensao); hmin = Math.min(hmin, t.altura); }
    if (m.t > 20 && m.t < 20.01) c.entrada.puxao = true;
    if (c.estado !== 'voando') break;
  }
  var n = soma.n || 1;
  console.log(def.id.padEnd(13), ok ? 'ok ' : 'NaN', c.estado.padEnd(7), 't', m.t.toFixed(0).padStart(3), 'elev', (soma.e / n * 57.3).toFixed(0).padStart(3) + '°', 'vel', (soma.v / n).toFixed(1), 'T', (soma.T / n).toFixed(0) + 'N', 'Tmax', tmax.toFixed(0) + 'N', 'altMin', hmin.toFixed(0));
});
