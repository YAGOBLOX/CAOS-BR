/* Gestos: soltar, puxar e desbicar (com giro). node testes/gestos.js [pipa] */
var P = require('./carregar.js');
var def = P.Pipas.por(process.argv[2] || 'curica');
var m = new P.Mundo({ vento: { vel: 6, dir: 0, rajada: 0.25, seed: 3 } });
var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), pipa: def, mao: [0, 1.5, 0], metros: 60 });
function rodar(s) { for (var k = 0; k < 240 * s; k++) m.passoFixo(m.dtFixo); }
function est(t) { var tl = c.telemetria(); console.log(t.padEnd(26), 'linha', tl.linha.toFixed(1), 'm  alt', tl.altura.toFixed(0), ' T', tl.tensao.toFixed(0), 'N  w', Math.hypot.apply(null, c.pipa.w).toFixed(1), c.estado); }
rodar(10); est('estável');
c.soltarGesto(1); rodar(2); est('1 soltar (+3 m)');
c.soltarGesto(1); rodar(2); est('2º soltar');
c.puxarGesto(1); rodar(2); est('1 puxar (-2,2 m)');
c.soltarGesto(1); var wmax = 0; c.desbicarGesto(1); for (var i = 0; i < 6; i++) { rodar(0.25); wmax = Math.max(wmax, Math.hypot.apply(null, c.pipa.w)); if (i % 2) c.desbicarGesto(1); }
console.log('giro: w máx', wmax.toFixed(1), 'rad/s'); est('após desbicadas');
c.puxarGesto(1); rodar(1); est('puxar durante giro'); rodar(8); est('8 s depois');
for (var q = 0; q < 6; q++) { rodar(5); est('+' + (8 + 5 * (q + 1)) + ' s'); }
