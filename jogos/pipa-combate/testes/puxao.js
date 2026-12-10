var P = require('./carregar.js');
function cena(forca, dur, vento, pote, metros, elevacao) {
  var def = JSON.parse(JSON.stringify(P.Pipas.teste)); def.cabresto = [0, 0.08, 0.20]; def.rabiola.S = 0.022;
  var m = new P.Mundo({ vento: { vel: vento, dir: 0, rajada: 0.3, seed: 5 } });
  var c = new P.Combatente(m, { pote: P.Linhas.por(pote), mao: [0, 1.5, 0], metros: metros, pipa: def, elevacao: elevacao });
  c.puxaDir = [0, 0, -1]; c.puxaForca = forca; c.puxaDur = dur;
  var dive = 0, altAntes = 0, Tm = 0, vm = 0, minA = 1e9, cut = false, trace = [];
  for (var k = 0; k < 240 * 40; k++) {
    if (m.t > 10 && Math.floor(m.t) % 8 === 4 && m.t - Math.floor(m.t) < 0.005) { c.entrada.puxao = true; altAntes = c.pipa.p[1]; }
    m.passoFixo(m.dtFixo);
    if (altAntes && m.t - Math.floor(m.t) < 3) { dive = Math.max(dive, altAntes - c.pipa.p[1]); }
    if (m.t > 3) minA = Math.min(minA, c.pipa.p[1]);
    Tm = Math.max(Tm, c.ultimaTensaoPipa); vm = Math.max(vm, Math.hypot(c.pipa.v[0], c.pipa.v[1], c.pipa.v[2]));
    if (m.eventos.length) cut = true;
  }
  console.log('puxão', forca + 'm/' + dur + 's', 'v' + vento, pote, '→ mergulho', dive.toFixed(0) + 'm', 'alt mín', minA.toFixed(0), 'vmax', vm.toFixed(1), 'Tmax', Tm.toFixed(0), cut ? 'CORTOU' : '');
}
[[2, .26], [4, .30], [6, .35], [8, .40]].forEach(function (p) { cena(p[0], p[1], 6, 'vera-cruz-10', 80, 0.65); });
cena(4, .30, 4, 'vera-cruz-10', 80, 0.65); cena(4, .30, 8, 'vera-cruz-10', 80, 0.65);
cena(4, .30, 6, 'nylon-lazer', 80, 0.65);
