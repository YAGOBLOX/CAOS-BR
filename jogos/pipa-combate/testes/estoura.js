/* Quanto estoura a linha com os gestos? node testes/estoura.js [pote] */
var P = require('./carregar.js');
var potes = process.argv[2] ? [process.argv[2]] : ['algodao-cru', 'nylon-lazer', 'poliester-10', 'vera-cruz-10', 'dyneema'];
potes.forEach(function (id) {
  var m = new P.Mundo({ vento: { vel: 5, dir: 0, rajada: 0.25, seed: 3 } }), pt = P.Linhas.por(id);
  var c = new P.Combatente(m, { pote: pt, pipa: P.Pipas.por('curica'), mao: [0, 1.5, 0], metros: 60 });
  var tmax = 0, k, ev = 0, cena = '';
  function rodar(s, nome) { for (var i = 0; i < 240 * s; i++) { m.passoFixo(m.dtFixo); tmax = Math.max(tmax, c.ultimaTensaoPipa, c.linhaMao ? c.linhaMao.tensaoMao() : 0); if (c.estado !== 'voando' && !cena) cena = nome; } }
  rodar(8, 'inicio');
  var ini = tmax; tmax = 0;
  for (var r = 0; r < 4; r++) { c.soltarGesto(1); rodar(1.2, 'soltar'); }
  var a = tmax; tmax = 0;
  for (r = 0; r < 4; r++) { c.puxarGesto(1); rodar(1.2, 'puxar'); }
  var b = tmax; tmax = 0;
  for (r = 0; r < 6; r++) { c.desbicarGesto(1); rodar(0.3, 'desbicar'); }
  var d = tmax; tmax = 0;
  for (r = 0; r < 3; r++) { c.soltarGesto(1); rodar(0.5, 'giro'); c.desbicarGesto(1); rodar(0.3, 'giro'); c.puxarGesto(1); rodar(1, 'giro'); }
  console.log(id.padEnd(16), 'fb', (pt.fb * 9.81).toFixed(0) + 'N', ' parado', ini.toFixed(0), 'soltar', a.toFixed(0), 'puxar', b.toFixed(0), 'desbicar', d.toFixed(0), 'giro', tmax.toFixed(0), c.estado, cena);
});
