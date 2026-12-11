/* Queda da pipa depois do corte: node testes/queda.js [pipa] */
var P = require('./carregar.js');
var def = P.Pipas.por(process.argv[2] || 'curica');
var m = new P.Mundo({ vento: { vel: 6, dir: 0, rajada: 0.25, seed: 3 } });
var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), pipa: def, mao: [0, 1.5, 0], metros: 80 });
for (var k = 0; k < 240 * 15; k++) m.passoFixo(m.dtFixo);
var l = c.linha, i = Math.floor(l.n * 0.4), B = l.dividir(i); m.addLinha(B); c.aoCortar(l, B, 'corte', 2, m);
console.log('corte em', i, 'de', l.n + B.n, 'estado', c.estado);
for (k = 0; k < 240 * 30; k++) { m.passoFixo(m.dtFixo); if (k % 240 === 0) console.log('t', (k / 240).toFixed(0), 'pos', c.pipa.p.map(function (v) { return v.toFixed(0); }).join(','), 'vel', Math.hypot.apply(null, c.pipa.v).toFixed(1), c.estado); }
