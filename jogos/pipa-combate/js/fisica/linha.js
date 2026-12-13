/* PIPA · linha como corrente de nós (XPBD):
   - massa e arrasto aerodinâmico por trecho, gravidade, atrito no chão;
   - elasticidade real do material (alongamento) e tensão medida em cada trecho;
   - carretel: soltar/recolher linha insere e remove nós na ponta da mão;
   - cada trecho tem integridade, cobertura abrasiva e calor (usados pelo corte);
   - rompe quando a tensão passa a resistência que sobrou no trecho.
   Os nós são numerados a partir da PIPA: nó 0 = pipa, último nó = mão. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  var MAXN = 520;
  var DS = 1.5;                    // comprimento nominal de um trecho (m)
  var CN = 1.2, CT = 0.05;         // arrasto normal e tangencial do fio
  var MU_MIN = 1.2e-4;             // massa mínima por metro (estabilidade numérica)

  function F64() { return new Float64Array(MAXN); }

  function LinhaSim(pote, o) {
    o = o || {};
    this.pote = pote;
    this.d = pote.d / 1000;
    this.r0 = this.d / 2;
    this.mu = Math.max(pote.g100 / 1e5, MU_MIN);           // kg/m
    this.fb = pote.fb * P.G;                               // N
    this.EA = this.fb / (pote.alg / 100);                  // rigidez axial (N)
    this.ds = o.ds || DS;
    this.metrosPote = P.Linhas.metros(pote);
    this.restante = this.metrosPote;                       // linha que ainda sobra no pote
    this.vCarretel = 0;                                    // m/s: >0 solta, <0 recolhe
    this.prendePipa = true;
    this.prendeMao = true;
    this.cortada = false;
    this.mao = [0, 0, 0]; this.maoV = [0, 0, 0];
    this.cab = [0, 0, 0]; this.cabV = [0, 0, 0];
    this.X = F64(); this.Y = F64(); this.Z = F64();
    this.VX = F64(); this.VY = F64(); this.VZ = F64();
    this.PX = F64(); this.PY = F64(); this.PZ = F64();
    this.W = F64();
    this.WX = F64(); this.WY = F64(); this.WZ = F64();
    this.rest = F64(); this.integ = F64(); this.cob = F64(); this.calor = F64();
    this.lam = F64(); this.tens = F64(); this.pico = F64();
    this.agr = new Int16Array(MAXN);   // grupo da linha que mais arranhou cada trecho (-1 = ninguém)
    this.agr.fill(-1);
    this.uid = LinhaSim.proxId++;
    this.grupo = o.grupo != null ? o.grupo : -1;
    this.n = 0;
    this.comp = 0;
    if (o.pipa && o.mao) this.iniciar(o.pipa, o.mao, o.comprimento || 60);
  }

  /* posiciona a linha reta entre a pipa e a mão; o comprimento total vem do pote */
  LinhaSim.prototype.iniciar = function (pipa, mao, comprimento) {
    var dx = pipa[0] - mao[0], dy = pipa[1] - mao[1], dz = pipa[2] - mao[2];
    var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    comprimento = Math.max(comprimento, dist);
    var n = Math.max(3, Math.round(comprimento / this.ds) + 1);
    this.n = n;
    var rest = comprimento / (n - 1);
    this.comp = comprimento;
    this.restante = Math.max(0, this.metrosPote - comprimento);
    for (var i = 0; i < n; i++) {
      var u = i / (n - 1);                       // 0 = pipa, 1 = mão
      this.X[i] = pipa[0] + (mao[0] - pipa[0]) * u;
      this.Y[i] = pipa[1] + (mao[1] - pipa[1]) * u;
      this.Z[i] = pipa[2] + (mao[2] - pipa[2]) * u;
      this.VX[i] = this.VY[i] = this.VZ[i] = 0;
      this.WX[i] = this.WY[i] = this.WZ[i] = 0;
      if (i < n - 1) { this.agr[i] = -1; this.rest[i] = rest; this.integ[i] = 1; this.cob[i] = 1; this.calor[i] = 0; this.lam[i] = 0; this.tens[i] = 0; this.pico[i] = 0; }
    }
    this.cab = pipa.slice(); this.mao = mao.slice();
    this.recalcMassas();
  };

  LinhaSim.prototype.recalcMassas = function () {
    var n = this.n, mu = this.mu;
    for (var i = 0; i < n; i++) {
      var l = 0;
      if (i > 0) l += this.rest[i - 1] * 0.5;
      if (i < n - 1) l += this.rest[i] * 0.5;
      var m = Math.max(mu * l, 2e-5);
      this.W[i] = 1 / m;
    }
    if (this.prendePipa) this.W[0] = 0;
    if (this.prendeMao) this.W[n - 1] = 0;
  };

  /* vento em cada nó, uma vez por quadro */
  LinhaSim.prototype.amostrarVento = function (vento, t) {
    var tmp = [0, 0, 0];
    for (var i = 0; i < this.n; i++) {
      vento.amostra(this.X[i], this.Y[i], this.Z[i], t, tmp);
      this.WX[i] = tmp[0]; this.WY[i] = tmp[1]; this.WZ[i] = tmp[2];
    }
  };

  LinhaSim.prototype.definirExtremos = function (mao, maoV, cab, cabV) {
    this.mao = mao; this.maoV = maoV; this.cab = cab; this.cabV = cabV;
  };

  /* ── fase 1: previsão de posição (gravidade, arrasto do ar, chão) ── */
  LinhaSim.prototype.predizer = function (dt) {
    var n = this.n, X = this.X, Y = this.Y, Z = this.Z, VX = this.VX, VY = this.VY, VZ = this.VZ;
    var PX = this.PX, PY = this.PY, PZ = this.PZ, W = this.W;
    var d = this.d, r0 = this.r0, g = P.G, rho = P.RHO;
    var last = n - 1, i;
    for (i = 0; i < n; i++) {
      if (W[i] === 0) {
        var pos = (i === 0) ? this.cab : this.mao, vel = (i === 0) ? this.cabV : this.maoV;
        PX[i] = pos[0]; PY[i] = pos[1]; PZ[i] = pos[2];
        VX[i] = vel[0]; VY[i] = vel[1]; VZ[i] = vel[2];
        continue;
      }
      var a = i > 0 ? i - 1 : i, b = i < last ? i + 1 : i;
      var tx = X[b] - X[a], ty = Y[b] - Y[a], tz = Z[b] - Z[a];
      var tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      var rx = VX[i] - this.WX[i], ry = VY[i] - this.WY[i], rz = VZ[i] - this.WZ[i];
      var rt = rx * tx + ry * ty + rz * tz;
      var vtx = rt * tx, vty = rt * ty, vtz = rt * tz;
      var vnx = rx - vtx, vny = ry - vty, vnz = rz - vtz;
      var vn = Math.sqrt(vnx * vnx + vny * vny + vnz * vnz);
      var L = ((i > 0 ? this.rest[i - 1] : 0) + (i < last ? this.rest[i] : 0)) * 0.5;
      var m = 1 / W[i];
      var kn = 0.5 * rho * CN * d * L * vn * dt / m;
      var kt = 0.5 * rho * CT * d * L * Math.abs(rt) * dt / m;
      if (kn > 4) kn = 4; if (kt > 4) kt = 4;
      var fn = 1 / (1 + kn), ft = 1 / (1 + kt);
      VX[i] = this.WX[i] + vnx * fn + vtx * ft;
      VY[i] = this.WY[i] + vny * fn + vty * ft - g * dt;
      VZ[i] = this.WZ[i] + vnz * fn + vtz * ft;
      PX[i] = X[i] + VX[i] * dt; PY[i] = Y[i] + VY[i] * dt; PZ[i] = Z[i] + VZ[i] * dt;
      if (PY[i] < r0) {
        PY[i] = r0;
        PX[i] = X[i] + (PX[i] - X[i]) * 0.55;
        PZ[i] = Z[i] + (PZ[i] - Z[i]) * 0.55;
      }
    }
    for (i = 0; i < n - 1; i++) this.lam[i] = 0;
  };

  /* ── fase 2: restrições de distância resolvidas DE UMA VEZ ao longo da corrente ──
     As restrições de uma corrente formam um sistema tridiagonal (cada trecho só divide nós com os vizinhos),
     então resolvemos com o algoritmo de Thomas. Varredura de Gauss-Seidel não converge em linhas longas e rígidas
     (media 2,5 N onde deveria dar 32 N). A corda só puxa: trechos frouxos saem do sistema (λ ≤ 0). */
  var sNx = new Float64Array(MAXN), sNy = new Float64Array(MAXN), sNz = new Float64Array(MAXN);
  var sDg = new Float64Array(MAXN), sRh = new Float64Array(MAXN), sOf = new Float64Array(MAXN);
  var sAc = new Uint8Array(MAXN);
  LinhaSim.prototype.resolverDist = function (dt) {
    var n = this.n, PX = this.PX, PY = this.PY, PZ = this.PZ, W = this.W;
    var lam = this.lam, rest = this.rest, EA = this.EA, dt2 = dt * dt, i;
    var m = n - 1;
    for (i = 0; i < m; i++) {
      var dx = PX[i + 1] - PX[i], dy = PY[i + 1] - PY[i], dz = PZ[i + 1] - PZ[i];
      var dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
      var ws = W[i] + W[i + 1];
      if (dd < 1e-9 || ws === 0) { sAc[i] = 0; sDg[i] = 1; sRh[i] = 0; sNx[i] = sNy[i] = sNz[i] = 0; continue; }
      var C = dd - rest[i];
      sNx[i] = dx / dd; sNy[i] = dy / dd; sNz[i] = dz / dd;
      if (C <= 0 && lam[i] === 0) { sAc[i] = 0; sDg[i] = 1; sRh[i] = 0; continue; }
      var alpha = (rest[i] / EA) / dt2;
      sAc[i] = 1; sDg[i] = ws + alpha; sRh[i] = -C - alpha * lam[i];
    }
    for (i = 0; i < m - 1; i++) {
      sOf[i] = (sAc[i] && sAc[i + 1]) ? -W[i + 1] * (sNx[i] * sNx[i + 1] + sNy[i] * sNy[i + 1] + sNz[i] * sNz[i + 1]) : 0;
    }
    for (i = 1; i < m; i++) {                      // eliminação (Thomas)
      var o = sOf[i - 1];
      if (o !== 0) { var f = o / sDg[i - 1]; sDg[i] -= f * o; sRh[i] -= f * sRh[i - 1]; }
    }
    sRh[m - 1] = sRh[m - 1] / sDg[m - 1];          // sRh passa a guardar Δλ
    for (i = m - 2; i >= 0; i--) sRh[i] = (sRh[i] - (sOf[i] !== 0 ? sOf[i] * sRh[i + 1] : 0)) / sDg[i];
    for (i = 0; i < m; i++) {
      if (!sAc[i]) continue;
      var dl = sRh[i], nl = lam[i] + dl;
      if (nl > 0) { dl = -lam[i]; nl = 0; }
      lam[i] = nl;
      var wi = W[i], wj = W[i + 1];
      PX[i] -= wi * sNx[i] * dl; PY[i] -= wi * sNy[i] * dl; PZ[i] -= wi * sNz[i] * dl;
      PX[i + 1] += wj * sNx[i] * dl; PY[i + 1] += wj * sNy[i] * dl; PZ[i + 1] += wj * sNz[i] * dl;
    }
  };

  /* ── fase 3: velocidades e posições finais; tensão de cada trecho ── */
  LinhaSim.prototype.finalizar = function (dt) {
    var n = this.n, X = this.X, Y = this.Y, Z = this.Z, VX = this.VX, VY = this.VY, VZ = this.VZ;
    var PX = this.PX, PY = this.PY, PZ = this.PZ, W = this.W, r0 = this.r0, idt = 1 / dt, dt2 = dt * dt, i;
    for (i = 0; i < n; i++) {
      if (W[i] !== 0) {
        if (PY[i] < r0) PY[i] = r0;
        VX[i] = (PX[i] - X[i]) * idt; VY[i] = (PY[i] - Y[i]) * idt; VZ[i] = (PZ[i] - Z[i]) * idt;
      }
      X[i] = PX[i]; Y[i] = PY[i]; Z[i] = PZ[i];
    }
    var tens = this.tens, pico = this.pico, lam = this.lam;
    for (i = 0; i < n - 1; i++) {
      var T = -lam[i] / dt2;
      tens[i] += (T - tens[i]) * 0.25;
      if (tens[i] > pico[i]) pico[i] = tens[i];
    }
  };

  /* passo completo de uma linha sozinha (testes e pipa sem adversário) */
  LinhaSim.prototype.passo = function (dt) {
    this.predizer(dt);
    for (var it = 0; it < 4; it++) this.resolverDist(dt);
    this.finalizar(dt);
  };

  /* soltar (+) e recolher (-) linha na ponta da mão */
  LinhaSim.prototype.carretel = function (dt) {
    if (!this.prendeMao || this.vCarretel === 0) return;
    var delta = this.vCarretel * dt;
    if (delta > 0) {
      if (delta > this.restante) delta = Math.max(0, this.restante);   // acabou o pote
    } else {
      if (this.comp + delta < 3) delta = Math.min(0, 3 - this.comp);   // não recolhe tudo
    }
    if (delta === 0) return;
    var h = this.n - 1;
    this.rest[h - 1] += delta;
    this.comp += delta;
    this.restante -= delta;
    var r = this.rest[h - 1];
    if (r > this.ds * 1.5 && this.n < MAXN - 2) this.inserirNo();
    else if (r < this.ds * 0.5 && this.n > 3) this.fundirNo();
    else {
      this.W[h - 1] = this.massaInv(h - 1);
    }
  };

  LinhaSim.prototype.massaInv = function (i) {
    var l = 0;
    if (i > 0) l += this.rest[i - 1] * 0.5;
    if (i < this.n - 1) l += this.rest[i] * 0.5;
    return 1 / Math.max(this.mu * l, 2e-5);
  };

  LinhaSim.prototype.copiarNo = function (de, para) {
    this.X[para] = this.X[de]; this.Y[para] = this.Y[de]; this.Z[para] = this.Z[de];
    this.VX[para] = this.VX[de]; this.VY[para] = this.VY[de]; this.VZ[para] = this.VZ[de];
    this.WX[para] = this.WX[de]; this.WY[para] = this.WY[de]; this.WZ[para] = this.WZ[de];
  };

  LinhaSim.prototype.inserirNo = function () {
    var h = this.n - 1;                          // nó da mão
    var r = this.rest[h - 1];
    this.copiarNo(h, h + 1);                     // mão vai para h+1
    var f = this.ds / r;
    this.X[h] = this.X[h - 1] + (this.X[h + 1] - this.X[h - 1]) * f;
    this.Y[h] = this.Y[h - 1] + (this.Y[h + 1] - this.Y[h - 1]) * f;
    this.Z[h] = this.Z[h - 1] + (this.Z[h + 1] - this.Z[h - 1]) * f;
    this.VX[h] = this.VX[h - 1] + (this.VX[h + 1] - this.VX[h - 1]) * f;
    this.VY[h] = this.VY[h - 1] + (this.VY[h + 1] - this.VY[h - 1]) * f;
    this.VZ[h] = this.VZ[h - 1] + (this.VZ[h + 1] - this.VZ[h - 1]) * f;
    this.rest[h - 1] = this.ds;
    this.rest[h] = r - this.ds;                  // pedaço novo, direto do pote: linha nova
    this.agr[h] = -1; this.integ[h] = 1; this.cob[h] = 1; this.calor[h] = 0; this.lam[h] = 0; this.tens[h] = this.tens[h - 1]; this.pico[h] = 0;
    this.n++;
    this.W[h + 1] = 0;
    this.W[h] = this.massaInv(h);
    this.W[h - 1] = this.massaInv(h - 1);
    if (!this.prendeMao) this.W[this.n - 1] = this.massaInv(this.n - 1);
  };

  LinhaSim.prototype.fundirNo = function () {
    var h = this.n - 1;                          // mão
    var s = h - 2;                               // trecho antes do nó que sai
    this.rest[s] += this.rest[h - 1];
    this.integ[s] = Math.min(this.integ[s], this.integ[h - 1]);
    this.cob[s] = Math.min(this.cob[s], this.cob[h - 1]);
    this.calor[s] = Math.max(this.calor[s], this.calor[h - 1]);
    this.tens[s] = Math.max(this.tens[s], this.tens[h - 1]);
    this.copiarNo(h, h - 1);
    this.n--;
    this.W[this.n - 1] = 0;
    this.W[this.n - 2] = this.massaInv(this.n - 2);
  };

  /* resistência que sobrou no trecho i (N) */
  LinhaSim.prototype.resistenciaTrecho = function (i, umidade) {
    var u = 1 - 0.35 * (umidade || 0) * this.pote.umid;
    return this.fb * this.integ[i] * u;
  };

  /* devolve o índice do primeiro trecho que arrebentou, ou -1 */
  LinhaSim.prototype.rupturaIndice = function (umidade) {
    if (this.imune) return -1;                       // durante o lançamento assistido a linha não arrebenta
    for (var i = 0; i < this.n - 1; i++) {
      if (this.pico[i] > this.resistenciaTrecho(i, umidade)) return i;
    }
    return -1;
  };

  LinhaSim.prototype.zerarPico = function () {
    for (var i = 0; i < this.n - 1; i++) this.pico[i] = this.tens[i];
  };

  /* corta no trecho i: esta linha fica com o lado da pipa; devolve o lado da mão */
  LinhaSim.prototype.dividir = function (i) {
    var B = Object.create(LinhaSim.prototype);
    var k;
    for (k in this) if (Object.prototype.hasOwnProperty.call(this, k)) B[k] = this[k];
    B.X = F64(); B.Y = F64(); B.Z = F64(); B.VX = F64(); B.VY = F64(); B.VZ = F64();
    B.PX = F64(); B.PY = F64(); B.PZ = F64(); B.W = F64(); B.WX = F64(); B.WY = F64(); B.WZ = F64();
    B.uid = LinhaSim.proxId++; B.agr = new Int16Array(MAXN); B.agr.fill(-1);
    B.rest = F64(); B.integ = F64(); B.cob = F64(); B.calor = F64(); B.lam = F64(); B.tens = F64(); B.pico = F64();
    var nB = this.n - (i + 1), c;
    for (c = 0; c < nB; c++) {
      var s = i + 1 + c;
      B.X[c] = this.X[s]; B.Y[c] = this.Y[s]; B.Z[c] = this.Z[s];
      B.VX[c] = this.VX[s]; B.VY[c] = this.VY[s]; B.VZ[c] = this.VZ[s];
      B.WX[c] = this.WX[s]; B.WY[c] = this.WY[s]; B.WZ[c] = this.WZ[s];
      if (c < nB - 1) { B.agr[c] = this.agr[s]; B.rest[c] = this.rest[s]; B.integ[c] = this.integ[s]; B.cob[c] = this.cob[s]; B.calor[c] = this.calor[s]; B.tens[c] = 0; B.pico[c] = 0; }
    }
    B.n = nB;
    B.prendePipa = false;
    B.prendeMao = this.prendeMao;
    B.cortada = true;
    var cB = 0; for (c = 0; c < nB - 1; c++) cB += B.rest[c];
    B.comp = cB;
    B.recalcMassas();
    B.W[0] = 1 / Math.max(B.mu * B.rest[0] * 0.5, 2e-5);
    // este lado: nós 0..i
    this.n = i + 1;
    this.prendeMao = false;
    this.cortada = true;
    this.restante = 0; this.vCarretel = 0;
    var cA = 0; for (c = 0; c < i; c++) cA += this.rest[c];
    this.comp = cA;
    this.recalcMassas();
    this.W[this.n - 1] = 1 / Math.max(this.mu * this.rest[this.n - 2] * 0.5, 2e-5);
    for (c = 0; c < this.n - 1; c++) { this.tens[c] = 0; this.pico[c] = 0; }
    return B;
  };

  /* leituras para HUD e para a pipa */
  LinhaSim.prototype.tensaoPipa = function () { return this.n > 1 ? this.tens[0] : 0; };
  LinhaSim.prototype.tensaoMao = function () { return this.n > 1 ? this.tens[this.n - 2] : 0; };
  LinhaSim.prototype.tensaoMax = function () {
    var m = 0;
    for (var i = 0; i < this.n - 1; i++) if (this.tens[i] > m) m = this.tens[i];
    return m;
  };
  LinhaSim.prototype.integridadeMin = function () {
    var m = 1;
    for (var i = 0; i < this.n - 1; i++) if (this.integ[i] < m) m = this.integ[i];
    return m;
  };
  /* direção (unitária) da pipa para o primeiro nó: onde a linha puxa a pipa */
  LinhaSim.prototype.direcaoNaPipa = function (out) {
    var dx = this.X[1] - this.X[0], dy = this.Y[1] - this.Y[0], dz = this.Z[1] - this.Z[0];
    var l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    out[0] = dx / l; out[1] = dy / l; out[2] = dz / l;
    return out;
  };
  LinhaSim.prototype.direcaoNaMao = function (out) {
    var h = this.n - 1;
    var dx = this.X[h - 1] - this.X[h], dy = this.Y[h - 1] - this.Y[h], dz = this.Z[h - 1] - this.Z[h];
    var l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    out[0] = dx / l; out[1] = dy / l; out[2] = dz / l;
    return out;
  };

  LinhaSim.proxId = 1;
  LinhaSim.MAXN = MAXN;
  LinhaSim.DS = DS;
  P.LinhaSim = LinhaSim;
})();
