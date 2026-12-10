var P = require('./carregar.js');
function rodar(nome, mod) {
  var def = JSON.parse(JSON.stringify(P.Pipas.teste)); mod(def);
  var m = new P.Mundo({ vento: { vel: 7, dir: 0, rajada: 0.15, seed: 3 } });
  var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), mao: [0, 1.5, 0], metros: 80, pipa: def });
  c.puxaDir = [0, 0, -1];
  var minAlt = 1e9, maxAlt = 0, maxT = 0, maxA = 0, minA = 9, v10 = 0, alt6 = 0, ok = true;
  for (var k = 0; k < 240 * 16; k++) {
    if (m.t > 8 && m.t < 8.005) c.entrada.puxao = true;
    m.passoFixo(m.dtFixo);
    if (Math.abs(m.t - 8) < 0.003) alt6 = c.pipa.p[1];
    if (m.t > 8) { minAlt = Math.min(minAlt, c.pipa.p[1]); maxT = Math.max(maxT, c.ultimaTensaoPipa); maxA = Math.max(maxA, c.pipa.alfa); minA = Math.min(minA, c.pipa.alfa); v10 = Math.max(v10, Math.hypot(c.pipa.v[0], c.pipa.v[1], c.pipa.v[2])); }
    if (!isFinite(c.pipa.p[0])) { ok = false; break; }
  }
  console.log(nome.padEnd(34), ok ? '' : 'NaN!', 'alt antes', alt6.toFixed(1), 'min depois', minAlt.toFixed(1), '→ queda', (alt6 - minAlt).toFixed(1) + 'm', '| vmax', v10.toFixed(1), 'Tmax', maxT.toFixed(0), 'AoA', (minA * 57.3).toFixed(0) + '..' + (maxA * 57.3).toFixed(0) + '°', c.estado);
}
rodar('base', function () {});
rodar('sem rabiola', function (d) { d.rabiola.S = 0; });
rodar('rabiola pequena', function (d) { d.rabiola.S = 0.010; });
rodar('cabresto alto (0.16)', function (d) { d.cabresto[1] = 0.16; });
rodar('cabresto baixo (0.0)', function (d) { d.cabresto[1] = 0.0; });
rodar('sem rabiola + cabresto 0.16', function (d) { d.rabiola.S = 0; d.cabresto[1] = 0.16; });
rodar('sem rabiola + amort 0.004', function (d) { d.rabiola.S = 0; d.amortecimentoAng = 0.004; });
