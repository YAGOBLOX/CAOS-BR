/* PIPA · corpo rígido da pipa com aerodinâmica por painéis.
   Cada painel recebe o vento relativo (inclui a rotação da pipa), calcula ângulo de ataque,
   sustentação e arrasto de placa com perda de sustentação; a rabiola dá estabilidade;
   a linha puxa pelo cabresto e gera torque. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  function Pipa(def, pos, q) {
    this.def = def;
    this.m = def.massa;
    this.mEf = def.massa + def.massaVirtual;
    this.I = def.I.map(function (v) { return v * 1.3; });
    this.p = pos.slice();
    this.v = [0, 0, 0];
    this.q = q ? q.slice() : [1, 0, 0, 0];
    this.w = [0, 0, 0];          // velocidade angular no mundo
    this.R = P.q.matriz(this.q);
    this.vento = [0, 0, 0];      // vento no centro (atualizado por quadro)
    this.F = [0, 0, 0];          // última força aerodinâmica (para o HUD)
    this.noChao = false;
    this.alfa = 0;               // ângulo de ataque médio (rad), para o HUD
    this.rabiolaPts = null;
    this.acLat = null;           // aceleração lateral (m/s², mundo) da desbicada
    this.arranco = 0;            // 0..1: arranco para cima logo depois de desbicar (em múltiplos do peso)
    this.pesoExtra = 0;          // pipa solta (linha cortada): cai de forma natural, balançando
    this.tFlut = 0;
  }

  function clFun(p, x) {            // x >= 0
    var s = P.smooth(p.anguloPerda - 0.08, p.anguloPerda + 0.20, x);
    var pre = p.clSlope * Math.min(x, p.anguloPerda);
    var pos = p.clPos * Math.sin(2 * x);
    return pre * (1 - s) + pos * s;
  }
  function cdFun(p, x, cl) {
    var s = P.smooth(p.anguloPerda - 0.08, p.anguloPerda + 0.20, x);
    var pre = p.cd0 + p.kInd * cl * cl;
    var sx = Math.sin(x);
    var pos = p.cd0 + p.cdPlaca * sx * sx;
    return pre * (1 - s) + pos * s;
  }

  Pipa.prototype.pontoCabresto = function (out) {
    var c = this.def.cabresto, R = this.R;
    out[0] = this.p[0] + R[0] * c[0] + R[1] * c[1] + R[2] * c[2];
    out[1] = this.p[1] + R[3] * c[0] + R[4] * c[1] + R[5] * c[2];
    out[2] = this.p[2] + R[6] * c[0] + R[7] * c[1] + R[8] * c[2];
    return out;
  };
  Pipa.prototype.velCabresto = function (out) {
    var c = this.def.cabresto, R = this.R;
    var rx = R[0] * c[0] + R[1] * c[1] + R[2] * c[2];
    var ry = R[3] * c[0] + R[4] * c[1] + R[5] * c[2];
    var rz = R[6] * c[0] + R[7] * c[1] + R[8] * c[2];
    out[0] = this.v[0] + this.w[1] * rz - this.w[2] * ry;
    out[1] = this.v[1] + this.w[2] * rx - this.w[0] * rz;
    out[2] = this.v[2] + this.w[0] * ry - this.w[1] * rx;
    return out;
  };
  /* ponto do corpo (coordenadas locais) no mundo */
  Pipa.prototype.mundo = function (loc, out) {
    var R = this.R;
    out[0] = this.p[0] + R[0] * loc[0] + R[1] * loc[1] + R[2] * loc[2];
    out[1] = this.p[1] + R[3] * loc[0] + R[4] * loc[1] + R[5] * loc[2];
    out[2] = this.p[2] + R[6] * loc[0] + R[7] * loc[1] + R[8] * loc[2];
    return out;
  };

  /* dt passo fixo; fLinha = força da linha (N, mundo) aplicada no cabresto */
  Pipa.prototype.passo = function (dt, fLinha) {
    var d = this.def, R = this.R, w = this.w, v = this.v, wind = this.vento;
    var fx = 0, fy = -this.m * P.G * (1 + this.pesoExtra) + this.m * P.G * (this.arranco || 0), fz = 0, tx = 0, ty = 0, tz = 0;
    if (this.acLat) { fx += this.m * this.acLat[0]; fy += this.m * this.acLat[1]; fz += this.m * this.acLat[2]; }
    var rho = P.RHO, i;
    var sumAlfa = 0;

    for (i = 0; i < d.paineis.length; i++) {
      var pn = d.paineis[i];
      var rb = pn.p, nb = pn.n;
      // deslocamento do centro de pressão (mais perto do topo com o ar colado)
      var rx0 = R[0] * rb[0] + R[1] * (rb[1]) + R[2] * rb[2];
      var ry0 = R[3] * rb[0] + R[4] * (rb[1]) + R[5] * rb[2];
      var rz0 = R[6] * rb[0] + R[7] * (rb[1]) + R[8] * rb[2];
      var nx = R[0] * nb[0] + R[1] * nb[1] + R[2] * nb[2];
      var ny = R[3] * nb[0] + R[4] * nb[1] + R[5] * nb[2];
      var nz = R[6] * nb[0] + R[7] * nb[1] + R[8] * nb[2];
      var vpx = v[0] + w[1] * rz0 - w[2] * ry0;
      var vpy = v[1] + w[2] * rx0 - w[0] * rz0;
      var vpz = v[2] + w[0] * ry0 - w[1] * rx0;
      var ux = wind[0] - vpx, uy = wind[1] - vpy, uz = wind[2] - vpz;
      var us = Math.sqrt(ux * ux + uy * uy + uz * uz);
      if (us < 1e-3) continue;
      var uhx = ux / us, uhy = uy / us, uhz = uz / us;
      var sn = uhx * nx + uhy * ny + uhz * nz;       // seno do ângulo (ar vindo "contra" a normal => sn<0)
      var a = Math.asin(P.clamp(-sn, -1, 1));        // >0: o ar bate na face da frente
      var ae = a + d.camber;
      var sg = ae < 0 ? -1 : 1, x = Math.abs(ae);
      var cl = clFun(d, x), cdv = cdFun(d, x, cl);
      cl *= sg;
      // direção da sustentação: perpendicular ao fluxo, do lado oposto ao que o ar bate
      var lx = -nx - (-nx * uhx - ny * uhy - nz * uhz) * uhx;
      var ly = -ny - (-nx * uhx - ny * uhy - nz * uhz) * uhy;
      var lz = -nz - (-nx * uhx - ny * uhy - nz * uhz) * uhz;
      var ll = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
      lx /= ll; ly /= ll; lz /= ll;
      var q = 0.5 * rho * us * us * pn.A;
      var Fx = q * (cdv * uhx + cl * lx), Fy = q * (cdv * uhy + cl * ly), Fz = q * (cdv * uhz + cl * lz);
      // ponto de aplicação: desloca o centro de pressão para o topo enquanto não houve perda
      var colado = 1 - P.smooth(d.anguloPerda - 0.08, d.anguloPerda + 0.20, x);
      var dy = d.cpDesloc * colado;
      var rx = rx0 + R[1] * dy, ry = ry0 + R[4] * dy, rz = rz0 + R[7] * dy;
      fx += Fx; fy += Fy; fz += Fz;
      tx += ry * Fz - rz * Fy; ty += rz * Fx - rx * Fz; tz += rx * Fy - ry * Fx;
      sumAlfa += a;
    }
    this.alfa = sumAlfa / d.paineis.length;

    /* rabiola: arrasto no ponto traseiro */
    var rb2 = d.rabiola;
    if (rb2 && rb2.S > 0) {
      var tpx = R[0] * rb2.p[0] + R[1] * rb2.p[1] + R[2] * rb2.p[2];
      var tpy = R[3] * rb2.p[0] + R[4] * rb2.p[1] + R[5] * rb2.p[2];
      var tpz = R[6] * rb2.p[0] + R[7] * rb2.p[1] + R[8] * rb2.p[2];
      var vtx = v[0] + w[1] * tpz - w[2] * tpy, vty = v[1] + w[2] * tpx - w[0] * tpz, vtz = v[2] + w[0] * tpy - w[1] * tpx;
      var ax = wind[0] - vtx, ay = wind[1] - vty, az = wind[2] - vtz;
      var as = Math.sqrt(ax * ax + ay * ay + az * az);
      var qt = 0.5 * rho * rb2.Cd * rb2.S * as;
      var Tx = qt * ax, Ty = qt * ay, Tz = qt * az;
      fx += Tx; fy += Ty; fz += Tz;
      tx += tpy * Tz - tpz * Ty; ty += tpz * Tx - tpx * Tz; tz += tpx * Ty - tpy * Tx;
    }
    this.F[0] = fx; this.F[1] = fy + this.m * P.G; this.F[2] = fz;

    /* linha no cabresto */
    if (fLinha) {
      var c = d.cabresto;
      var cx = R[0] * c[0] + R[1] * c[1] + R[2] * c[2];
      var cy = R[3] * c[0] + R[4] * c[1] + R[5] * c[2];
      var cz = R[6] * c[0] + R[7] * c[1] + R[8] * c[2];
      fx += fLinha[0]; fy += fLinha[1]; fz += fLinha[2];
      tx += cy * fLinha[2] - cz * fLinha[1];
      ty += cz * fLinha[0] - cx * fLinha[2];
      tz += cx * fLinha[1] - cy * fLinha[0];
    }

    /* pipa solta: balança e roda enquanto cai (folha de papel) */
    if (this.pesoExtra > 0) {
      this.tFlut += dt;
      var fa = Math.min(1, this.pesoExtra / 3) * this.m * 0.9;
      tx += Math.sin(this.tFlut * 3.1 + 1) * fa * 0.35; ty += Math.sin(this.tFlut * 2.3) * fa * 0.25; tz += Math.sin(this.tFlut * 4.1 + 2) * fa * 0.45;
      var ah = Math.exp(-0.35 * this.pesoExtra * dt); v[0] *= ah; v[2] *= ah;
    }

    /* amortecimento angular */
    var ca = d.amortecimentoAng;
    tx -= ca * w[0]; ty -= ca * w[1]; tz -= ca * w[2];

    /* rotação: resolve no corpo */
    var tb = P.mulMatT(R, [tx, ty, tz]);
    var wb = P.mulMatT(R, w);
    var I = this.I;
    var gx = (tb[0] - (wb[1] * I[2] * wb[2] - wb[2] * I[1] * wb[1])) / I[0];
    var gy = (tb[1] - (wb[2] * I[0] * wb[0] - wb[0] * I[2] * wb[2])) / I[1];
    var gz = (tb[2] - (wb[0] * I[1] * wb[1] - wb[1] * I[0] * wb[0])) / I[2];
    wb[0] += gx * dt; wb[1] += gy * dt; wb[2] += gz * dt;
    var wn = P.mulMat(R, wb);
    w[0] = wn[0]; w[1] = wn[1]; w[2] = wn[2];

    /* translação */
    v[0] += fx / this.mEf * dt; v[1] += fy / this.mEf * dt; v[2] += fz / this.mEf * dt;
    this.p[0] += v[0] * dt; this.p[1] += v[1] * dt; this.p[2] += v[2] * dt;

    /* orientação */
    var qq = this.q;
    var hw = [0, w[0], w[1], w[2]];
    var dq = P.q.mul(hw, qq);
    qq[0] += 0.5 * dt * dq[0]; qq[1] += 0.5 * dt * dq[1]; qq[2] += 0.5 * dt * dq[2]; qq[3] += 0.5 * dt * dq[3];
    P.q.norm(qq);
    this.R = P.q.matriz(qq);

    /* chão */
    var low = 1e9, tmp = [0, 0, 0], verts = [d.topo, d.base, d.pontaE, d.pontaD];
    for (i = 0; i < 4; i++) { this.mundo(verts[i], tmp); if (tmp[1] < low) low = tmp[1]; }
    this.noChao = false;
    if (low < 0.02) {
      this.p[1] += 0.02 - low;
      if (v[1] < 0) v[1] *= -0.05;
      var at = Math.exp(-6 * dt);
      v[0] *= at; v[2] *= at;
      var ar = Math.exp(-8 * dt);
      w[0] *= ar; w[1] *= ar; w[2] *= ar;
      this.noChao = true;
    }
  };

  P.Pipa = Pipa;
})();
