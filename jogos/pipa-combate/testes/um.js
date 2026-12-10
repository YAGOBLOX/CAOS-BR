var P = require('./carregar.js');
function ens(a, b, o) {
  var t0 = Date.now();
  var r = P.Ensaio.rodar(P.Linhas.por(a), P.Linhas.por(b), o);
  console.log(a, 'x', b, '→ perdeu:', r.perdedor, 'em', r.t && r.t.toFixed(2) + 's', r.causa, '| Nmax', r.Nmax.toFixed(2), 'smax', r.smax.toFixed(2), 'integ A/B', r.integA.toFixed(2), r.integB.toFixed(2), 'calor', r.calorMax.toFixed(0), '(' + (Date.now() - t0) + 'ms)');
  return r;
}
ens('nylon-lazer', 'nylon-lazer');
ens('nylon-lazer', 'cerol-caseiro');
ens('vera-cruz-10', 'chilena');
ens('dyneema', 'algodao-cru');
