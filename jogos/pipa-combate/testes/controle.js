var P = require('./carregar.js');
function cena(nome, acao, seg) {
  var m = new P.Mundo({ vento: { vel: 7, dir: 0, rajada: 0.15, seed: 3 } });
  var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), mao: [0, 1.5, 0], metros: 80 });
  c.puxaDir = [0, 0, -1];                              // puxar para trás (a pipa está em +z)
  var out = [];
  for (var k = 0; k < 240 * seg; k++) {
    acao(c, m.t);
    m.passoFixo(m.dtFixo);
    if (k % 120 === 0) { var t = c.telemetria(), p = c.pipa.p; out.push('t' + m.t.toFixed(0) + ' alt' + t.altura.toFixed(0) + ' x' + p[0].toFixed(0) + ' z' + p[2].toFixed(0) + ' v' + t.vel.toFixed(1) + ' T' + t.tensao.toFixed(0) + ' d' + t.dist.toFixed(0)); }
    if (!isFinite(c.pipa.p[0])) { out.push('NaN'); break; }
  }
  console.log('== ' + nome + '\n' + out.join(' | '));
}
cena('nada', function () {}, 14);
cena('puxão em t=6 e 8', function (c, t) { if ((t > 6 && t < 6.01) || (t > 8 && t < 8.01)) c.entrada.puxao = true; }, 14);
cena('recolhe linha t=6..9', function (c, t) { c.entrada.carretel = (t > 6 && t < 9) ? -1 : 0; }, 14);
cena('solta linha t=6..9', function (c, t) { c.entrada.carretel = (t > 6 && t < 9) ? 1 : 0; }, 14);
cena('mão 3 m p/ esquerda em t=6', function (c, t) { c.maoBase[0] = t > 6 ? 3 : 0; }, 14);
