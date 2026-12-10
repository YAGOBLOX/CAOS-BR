/* PIPA · vento: velocidade média com gradiente de altura, rajadas que viajam com o ar,
   turbulência em três escalas, desvio de direção e correntes verticais leves. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  function Vento(o) {
    this.seed = 7;
    this.t = 0;
    this.definir(o || {});
  }
  Vento.prototype.definir = function (o) {
    if (o.vel != null) this.vel = o.vel;           // m/s medidos a 10 m de altura
    if (o.dir != null) this.dir = o.dir;           // rad; direção PARA onde o vento sopra
    if (o.rajada != null) this.rajada = o.rajada;  // 0..1
    if (o.seed != null) this.seed = o.seed;
    if (this.vel == null) this.vel = 6;
    if (this.dir == null) this.dir = 0;
    if (this.rajada == null) this.rajada = 0.35;
    this.dx = Math.sin(this.dir);
    this.dz = Math.cos(this.dir);
  };

  /* escreve em out o vento [x,y,z] no ponto (x,y,z) no tempo t */
  Vento.prototype.amostra = function (x, y, z, t, out) {
    var h = y < 0.5 ? 0.5 : (y > 300 ? 300 : y);
    var shear = Math.pow(h / 10, 0.16);
    var s = this.vel * 0.8 * t;                 // a turbulência anda com o ar
    var ax = x - this.dx * s, az = z - this.dz * s;
    var g = this.rajada, sd = this.seed;
    var n1 = P.ruido3(ax * 0.012, y * 0.02, az * 0.012 + t * 0.05, sd);
    var n2 = P.ruido3(ax * 0.06, y * 0.08, az * 0.06 + t * 0.4, sd + 3);
    var n3 = P.ruido3(ax * 0.3, y * 0.3, az * 0.3 + t * 1.5, sd + 9);
    var f = 1 + g * ((n1 - 0.5) * 1.6 + (n2 - 0.5) * 0.9 + (n3 - 0.5) * 0.35);
    if (f < 0.15) f = 0.15;
    var v = this.vel * shear * f;
    var ang = g * ((n1 - 0.5) * 0.9 + (n2 - 0.5) * 0.5);
    var c = Math.cos(ang), sn = Math.sin(ang);
    out[0] = v * (this.dx * c + this.dz * sn);
    out[2] = v * (-this.dx * sn + this.dz * c);
    out[1] = v * (0.06 + g * (n2 - 0.5) * 0.35);
    return out;
  };

  /* intensidade da rajada (1 = média) para o painel */
  Vento.prototype.fatorRajada = function (x, z, t) {
    var tmp = [0, 0, 0];
    this.amostra(x, 10, z, t, tmp);
    return Math.sqrt(tmp[0] * tmp[0] + tmp[2] * tmp[2]) / Math.max(0.01, this.vel);
  };

  P.Vento = Vento;
})();
