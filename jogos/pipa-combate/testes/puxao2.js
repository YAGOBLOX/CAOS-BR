var P = require('./carregar.js');
function cena(forca, dur, vento, cd0, kInd, ang) {
  var def = JSON.parse(JSON.stringify(P.Pipas.teste)); def.cabresto = [0, 0.08, 0.20]; def.rabiola.S = 0.022; def.cd0 = cd0; def.kInd = kInd;
  var m = new P.Mundo({ vento: { vel: vento, dir: 0, rajada: 0.3, seed: 5 } });
  var c = new P.Combatente(m, { pote: P.Linhas.por('vera-cruz-10'), mao: [0, 1.5, 0], metros: 80, pipa: def });
  c.puxaForca = forca; c.puxaDur = dur;
  var dive = 0, altAntes = 0, Tm = 0, vm = 0, minA = 1e9, maxA = 0, cut = false, vmedia = [];
  for (var k = 0; k < 240 * 45; k++) {
    if (m.t > 10 && Math.floor(m.t) % 7 === 4 && m.t - Math.floor(m.t) < 0.005) {
      var p = c.pipa.p, h = c.maoPos, dx = h[0] - p[0], dy = h[1] - p[1], dz = h[2] - p[2], l = Math.hypot(dx, dy, dz);
      var ux = dx / l, uy = dy / l, uz = dz / l;                  // direção kite→mão (a mão se afasta da pipa)
      var h2 = Math.hypot(ux, uz) || 1;
      // mistura: ang=0 só horizontal para trás; ang=1 toda a direção da linha
      c.puxaDir = [ux * ang + (ux / h2) * (1 - ang), uy * ang, uz * ang + (uz / h2) * (1 - ang)];
      var nl = Math.hypot(c.puxaDir[0], c.puxaDir[1], c.puxaDir[2]); c.puxaDir = c.puxaDir.map(function (x) { return x / nl; });
      c.entrada.puxao = true; altAntes = p[1];
    }
    m.passoFixo(m.dtFixo);
    if (altAntes && m.t - Math.floor(m.t) < 3 && m.t > 10) dive = Math.max(dive, altAntes - c.pipa.p[1]);
    if (m.t > 3) { minA = Math.min(minA, c.pipa.p[1]); maxA = Math.max(maxA, c.pipa.p[1]); }
    Tm = Math.max(Tm, c.ultimaTensaoPipa); vm = Math.max(vm, Math.hypot(c.pipa.v[0], c.pipa.v[1], c.pipa.v[2]));
    if (m.eventos.length) { cut = true; break; }
  }
  console.log('cd0', cd0, 'kInd', kInd, 'dir', ang, 'puxão', forca + 'm', 'v' + vento, '→ mergulho', dive.toFixed(0) + 'm', 'alt', minA.toFixed(0) + '..' + maxA.toFixed(0), 'vmax', vm.toFixed(1), 'Tmax', Tm.toFixed(0), cut ? 'CORTOU' : '');
}
[0, 0.5, 1].forEach(function (a) { cena(2.5, 0.28, 6, 0.15, 0.22, a); });
cena(4, 0.30, 6, 0.15, 0.22, 1); cena(4, 0.30, 7, 0.18, 0.28, 1); cena(4, 0.30, 5, 0.18, 0.28, 1);
