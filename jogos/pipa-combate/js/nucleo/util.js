/* PIPA · utilidades: espaço de nomes, matemática, aleatório, ruído, quaternions.
   Roda no navegador (window.PIPA) e no Node (globalThis.PIPA) para os testes. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  P.RHO = 1.2;     // densidade do ar (kg/m³)
  P.G = 9.81;      // gravidade (m/s²)
  P.JARDA = 0.9144;

  P.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  P.lerp = function (a, b, t) { return a + (b - a) * t; };
  P.smooth = function (a, b, x) { var t = P.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  P.sinal = function (x) { return x < 0 ? -1 : 1; };

  /* aleatório determinístico (mulberry32) */
  P.rng = function (seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ruído de valor 3D suave, retorna [0,1] */
  function h3(ix, iy, iz, seed) {
    var n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 1274126177) + Math.imul(seed | 0, 1103515245)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n = n ^ (n >>> 16);
    return (n >>> 0) / 4294967296;
  }
  function fade(t) { return t * t * (3 - 2 * t); }
  P.ruido3 = function (x, y, z, seed) {
    var ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    var fx = fade(x - ix), fy = fade(y - iy), fz = fade(z - iz);
    var a = h3(ix, iy, iz, seed), b = h3(ix + 1, iy, iz, seed);
    var c = h3(ix, iy + 1, iz, seed), d = h3(ix + 1, iy + 1, iz, seed);
    var e = h3(ix, iy, iz + 1, seed), f = h3(ix + 1, iy, iz + 1, seed);
    var g = h3(ix, iy + 1, iz + 1, seed), h = h3(ix + 1, iy + 1, iz + 1, seed);
    var ab = a + (b - a) * fx, cd = c + (d - c) * fx, ef = e + (f - e) * fx, gh = g + (h - g) * fx;
    var abcd = ab + (cd - ab) * fy, efgh = ef + (gh - ef) * fy;
    return abcd + (efgh - abcd) * fz;
  };

  /* vetores em arrays [x,y,z] (uso fora dos laços quentes) */
  P.v3 = {
    novo: function (x, y, z) { return [x || 0, y || 0, z || 0]; },
    add: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
    sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
    mul: function (a, s) { return [a[0] * s, a[1] * s, a[2] * s]; },
    dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
    cross: function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; },
    len: function (a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); },
    norm: function (a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    dist: function (a, b) { var x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }
  };

  /* quaternion [w,x,y,z] */
  P.q = {
    ident: function () { return [1, 0, 0, 0]; },
    mul: function (a, b) {
      return [
        a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
        a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
        a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
        a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]
      ];
    },
    norm: function (q) {
      var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1;
      q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l; return q;
    },
    eixoAngulo: function (ax, ang) {
      var s = Math.sin(ang / 2), l = Math.sqrt(ax[0] * ax[0] + ax[1] * ax[1] + ax[2] * ax[2]) || 1;
      return [Math.cos(ang / 2), ax[0] / l * s, ax[1] / l * s, ax[2] / l * s];
    },
    /* quaternion a partir das colunas (eixos x,y,z do corpo no mundo) */
    deEixos: function (ex, ey, ez) {
      var m00 = ex[0], m01 = ey[0], m02 = ez[0];
      var m10 = ex[1], m11 = ey[1], m12 = ez[1];
      var m20 = ex[2], m21 = ey[2], m22 = ez[2];
      var tr = m00 + m11 + m22, q;
      if (tr > 0) {
        var s = Math.sqrt(tr + 1) * 2;
        q = [0.25 * s, (m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s];
      } else if (m00 > m11 && m00 > m22) {
        var s1 = Math.sqrt(1 + m00 - m11 - m22) * 2;
        q = [(m21 - m12) / s1, 0.25 * s1, (m01 + m10) / s1, (m02 + m20) / s1];
      } else if (m11 > m22) {
        var s2 = Math.sqrt(1 + m11 - m00 - m22) * 2;
        q = [(m02 - m20) / s2, (m01 + m10) / s2, 0.25 * s2, (m12 + m21) / s2];
      } else {
        var s3 = Math.sqrt(1 + m22 - m00 - m11) * 2;
        q = [(m10 - m01) / s3, (m02 + m20) / s3, (m12 + m21) / s3, 0.25 * s3];
      }
      return P.q.norm(q);
    },
    /* matriz de rotação 3x3 (linha a linha) */
    matriz: function (q) {
      var w = q[0], x = q[1], y = q[2], z = q[3];
      return [
        1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
        2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
        2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)
      ];
    }
  };
  /* aplica matriz m (9) ao vetor v */
  P.mulMat = function (m, v) {
    return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  };
  /* aplica a transposta (inversa) de m ao vetor v */
  P.mulMatT = function (m, v) {
    return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
  };
})();
