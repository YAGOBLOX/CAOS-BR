/* PIPA · terreno do parque: pequenos relevos suaves, trilhas de terra e cor do gramado.
   Só visual (a física das linhas usa o chão plano em y = 0; o relevo é baixo, no máximo ~0,45 m). */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  var T = P.Terreno = {};

  /* altura do chão (m) */
  T.altura = function (x, z) {
    var h = 0.20 * Math.sin(x * 0.071 + 1.3) * Math.cos(z * 0.053 + 0.4)
          + 0.12 * Math.sin(x * 0.13 + z * 0.09 + 2.0)
          + 0.06 * Math.sin(x * 0.29 - z * 0.23 + 0.7)
          + 0.03 * Math.sin(x * 0.61 + z * 0.53);
    var r2 = x * x + z * z;
    if (r2 > 150 * 150) { var r = Math.sqrt(r2), k = Math.min(1, (r - 150) / 90); h += k * k * 5.5; }   // colinas ao redor
    // meia-lua plana junto ao ponto de partida (para a pessoa ficar firme)
    return h;
  };

  T.normal = function (x, z, out) {
    var e = 0.6, hx = T.altura(x + e, z) - T.altura(x - e, z), hz = T.altura(x, z + e) - T.altura(x, z - e);
    var nx = -hx / (2 * e), nz = -hz / (2 * e), l = Math.sqrt(nx * nx + 1 + nz * nz);
    out[0] = nx / l; out[1] = 1 / l; out[2] = nz / l; return out;
  };

  /* trilhas de terra (polilinhas) */
  var TRILHAS = [
    [[-170, -100], [-100, -52], [-50, -22], [0, -9], [45, -20], [100, -52], [170, -105]],
    [[12, -10], [32, 18], [62, 55], [98, 100], [150, 160]]
  ];
  function distSeg(px, pz, ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, t = ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz);
    t = t < 0 ? 0 : (t > 1 ? 1 : t);
    var qx = ax + dx * t - px, qz = az + dz * t - pz; return Math.sqrt(qx * qx + qz * qz);
  }
  /* 0 = grama, 1 = terra batida */
  T.terra = function (x, z) {
    var best = 1e9;
    for (var i = 0; i < TRILHAS.length; i++) {
      var t = TRILHAS[i];
      for (var j = 0; j < t.length - 1; j++) {
        // descarta rápido segmentos longe
        var d = distSeg(x, z, t[j][0], t[j][1], t[j + 1][0], t[j + 1][1]);
        if (d < best) best = d;
      }
    }
    var larg = 1.5;
    if (best > larg + 1.2) return 0;
    return best < larg ? 1 : 1 - (best - larg) / 1.2;
  };

  /* ruído barato e determinístico em [-1, 1] */
  T.ruido = function (x, z) {
    return 0.5 * Math.sin(x * 0.31 + Math.sin(z * 0.17) * 1.7) * Math.sin(z * 0.27 + Math.sin(x * 0.11) * 1.3)
         + 0.3 * Math.sin(x * 0.09 + z * 0.13) + 0.2 * Math.sin(x * 0.83 + z * 0.71);
  };
})();
