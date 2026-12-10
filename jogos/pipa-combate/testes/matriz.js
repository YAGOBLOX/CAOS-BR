/* Todos contra todos: quem corta quem, e em quantos segundos. Saída: matriz.json + resumo no console. */
var P = require('./carregar.js'), fs = require('fs');
var ids = P.Linhas.lista.map(function (p) { return p.id; });
var tMax = +process.argv[2] || 30, res = {}, t0 = Date.now();
ids.forEach(function (a) {
  res[a] = {};
  ids.forEach(function (b) {
    var r = P.Ensaio.rodar(P.Linhas.por(a), P.Linhas.por(b), { tMax: tMax });
    res[a][b] = { perdedor: r.perdedor, t: r.t, causa: r.causa, Nmax: +r.Nmax.toFixed(2) };
  });
});
fs.writeFileSync(__dirname + '/matriz.json', JSON.stringify(res));
// pontuação: vitórias (corta o outro sem ser cortado) e derrotas
var placar = ids.map(function (a) {
  var v = 0, d = 0, e = 0;
  ids.forEach(function (b) {
    if (a === b) return;
    var r1 = res[a][b], r2 = res[b][a];
    var aPerde1 = r1.perdedor === 'A', bPerde1 = r1.perdedor === 'B';
    var aPerde2 = r2.perdedor === 'B', bPerde2 = r2.perdedor === 'A';
    var perdeu = aPerde1 || aPerde2, ganhou = bPerde1 || bPerde2;
    if (ganhou && !perdeu) v++; else if (perdeu && !ganhou) d++; else e++;
  });
  return { id: a, v: v, d: d, e: e };
});
placar.sort(function (x, y) { return (y.v - y.d) - (x.v - x.d); });
console.log('tempo total', ((Date.now() - t0) / 1000).toFixed(1) + 's, tMax', tMax);
placar.forEach(function (p) { console.log(p.id.padEnd(22), 'vence', String(p.v).padStart(2), 'perde', String(p.d).padStart(2), 'empata', String(p.e).padStart(2)); });
