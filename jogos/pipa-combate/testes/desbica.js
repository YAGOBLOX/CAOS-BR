/* Só desbicadas seguidas (toques a cada 0,4 s): a pipa deve zigue-zaguear e subir, sem rodar em círculo. */
var P = require('./carregar.js');
var m = new P.Mundo({ vento: { vel: 5, dir: 0, rajada: 0.25, seed: 3 } });
var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), pipa: P.Pipas.por(process.argv[2] || 'curica'), mao: [0, 1.5, 0], metros: 60 });
function rodar(s) { for (var k = 0; k < 240 * s; k++) m.passoFixo(m.dtFixo); }
rodar(10);
for (var i = 0; i < 12; i++) { var p0 = c.pipa.p.slice(), xs = []; c.desbicarGesto(0); var mx = 0; for (var k = 0; k < Math.round(0.4 / (+process.argv[3] || 0.1)); k++) { rodar(+process.argv[3] || 0.1); mx = Math.max(mx, Math.hypot.apply(null, c.pipa.w)); xs.push(c.pipa.p[0]); }
  console.log("toque", i + 1, "x", xs.map(function (v) { return v.toFixed(1); }).join(" "), 'alt', c.pipa.p[1].toFixed(1), 'z', c.pipa.p[2].toFixed(1), 'w máx', mx.toFixed(1), 'T', c.telemetria().tensao.toFixed(0), c.estado); }
