/* PIPA · mundo: junta vento, linhas e pipas; resolve o CONTATO entre linhas e o CORTE.

   Como o corte funciona (resumo; detalhes no CLAUDE.md do jogo):
   1) contato: dois trechos de linhas diferentes não se atravessam (restrição de um lado só, com o
      lado "lembrado" para que uma linha rápida não vire para o outro lado sem ser cortada);
   2) a força normal N vem do multiplicador da restrição (λ/dt²) e a velocidade de deslizamento s
      é o movimento relativo dos dois materiais no ponto de contato (é isso que "serra");
   3) desgaste do núcleo do trecho A = K · N · s · abrasividade(B) · direção / (resistência à abrasão(A) · espessura(A));
      a cobertura de B (cerol, manja...) se gasta com N·s e some; atrito esquenta e derrete linhas fracas ao calor;
   4) um trecho rompe quando a tensão passa da resistência que sobrou (fb · integridade). */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  /* ajustes de balanceamento (mexa aqui para deixar o corte mais ou menos fácil) */
  var AJ = P.Ajustes = {
    KW: 0.020,        // desgaste do núcleo por (N·s·dt·abrasividade / (resAbr·mm))
    KC: 0.047,        // gasto da cobertura por (N·s·dt)
    KH: 27,           // aquecimento por (μ·N·s·dt / mm²)
    RESFRIA: 2.5,     // resfriamento (1/s)
    TEMP_BASE: 60, TEMP_POR_PONTO: 35,   // temperatura de amolecer = base + capTerm·ponto
    DIR_FRACA: 0.25,  // eficiência da cobertura "mão simples" no sentido ruim
    CAPTURA: 0.15,    // distância (m) em que o contato passa a ser "lembrado"
    SUBPASSOS_CAND: 4 // a cada quantos passos refaz a lista de pares candidatos
  };

  /* ───── geometria: ponto mais próximo entre dois segmentos (Ericson) ───── */
  var S_ = 0, T_ = 0;
  function cmp(p1x, p1y, p1z, q1x, q1y, q1z, p2x, p2y, p2z, q2x, q2y, q2z) {
    var d1x = q1x - p1x, d1y = q1y - p1y, d1z = q1z - p1z;
    var d2x = q2x - p2x, d2y = q2y - p2y, d2z = q2z - p2z;
    var rx = p1x - p2x, ry = p1y - p2y, rz = p1z - p2z;
    var a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z;
    var f = d2x * rx + d2y * ry + d2z * rz;
    var s, t;
    if (a <= 1e-12 && e <= 1e-12) { S_ = 0; T_ = 0; return; }
    if (a <= 1e-12) { s = 0; t = P.clamp(f / e, 0, 1); }
    else {
      var c = d1x * rx + d1y * ry + d1z * rz;
      if (e <= 1e-12) { t = 0; s = P.clamp(-c / a, 0, 1); }
      else {
        var b = d1x * d2x + d1y * d2y + d1z * d2z;
        var den = a * e - b * b;
        s = den > 1e-12 ? P.clamp((b * f - c * e) / den, 0, 1) : 0;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = P.clamp(-c / a, 0, 1); }
        else if (t > 1) { t = 1; s = P.clamp((b - c) / a, 0, 1); }
      }
    }
    S_ = s; T_ = t;
  }

  function Mundo(o) {
    o = o || {};
    this.t = 0;
    this.vento = new P.Vento(o.vento);
    this.linhas = [];
    this.combatentes = [];
    this.umidade = o.umidade || 0;
    this.eventos = [];
    this.cand = [];
    this.mapaSinal = {};
    this.passoN = 0;
    this.contatosAtivos = 0;
    this.dtFixo = 1 / 240;
    this.acum = 0;
    this.stats = { contatos: 0, Nmax: 0, smax: 0 };
  }

  Mundo.prototype.addLinha = function (l) { this.linhas.push(l); return l; };

  /* lista de pares de trechos próximos (a cada poucos passos) */
  Mundo.prototype.reconstruirCandidatos = function () {
    var L = this.linhas, novo = [], mapa = {};
    for (var a = 0; a < L.length; a++) {
      var la = L[a];
      for (var b = a + 1; b < L.length; b++) {
        var lb = L[b];
        if (la.grupo !== -1 && la.grupo === lb.grupo) continue;
        // caixa grande das duas linhas
        var i, j;
        var ax0 = 1e9, ax1 = -1e9, az0 = 1e9, az1 = -1e9, ay0 = 1e9, ay1 = -1e9;
        for (i = 0; i < la.n; i++) { if (la.X[i] < ax0) ax0 = la.X[i]; if (la.X[i] > ax1) ax1 = la.X[i]; if (la.Z[i] < az0) az0 = la.Z[i]; if (la.Z[i] > az1) az1 = la.Z[i]; if (la.Y[i] < ay0) ay0 = la.Y[i]; if (la.Y[i] > ay1) ay1 = la.Y[i]; }
        var bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9, by0 = 1e9, by1 = -1e9;
        for (j = 0; j < lb.n; j++) { if (lb.X[j] < bx0) bx0 = lb.X[j]; if (lb.X[j] > bx1) bx1 = lb.X[j]; if (lb.Z[j] < bz0) bz0 = lb.Z[j]; if (lb.Z[j] > bz1) bz1 = lb.Z[j]; if (lb.Y[j] < by0) by0 = lb.Y[j]; if (lb.Y[j] > by1) by1 = lb.Y[j]; }
        var mg = 2;
        if (ax1 + mg < bx0 || bx1 + mg < ax0 || az1 + mg < bz0 || bz1 + mg < az0 || ay1 + mg < by0 || by1 + mg < ay0) continue;
        for (i = 0; i < la.n - 1; i++) {
          var mx = (la.X[i] + la.X[i + 1]) * 0.5, my = (la.Y[i] + la.Y[i + 1]) * 0.5, mz = (la.Z[i] + la.Z[i + 1]) * 0.5;
          var ra = la.rest[i] * 0.5 + 0.7;
          for (j = 0; j < lb.n - 1; j++) {
            var dx = mx - (lb.X[j] + lb.X[j + 1]) * 0.5, dy = my - (lb.Y[j] + lb.Y[j + 1]) * 0.5, dz = mz - (lb.Z[j] + lb.Z[j + 1]) * 0.5;
            var rr = ra + lb.rest[j] * 0.5;
            if (dx * dx + dy * dy + dz * dz > rr * rr) continue;
            var k = la.uid + ':' + i + ':' + lb.uid + ':' + j;
            var c = { a: la, b: lb, i: i, j: j, key: k, sgn: this.mapaSinal[k] || 0, lamN: 0, pen: 0, fric: 0, N: 0, s: 0,
              cs: 0, ct: 0, vrx: 0, vry: 0, vrz: 0, ativo: false };
            mapa[k] = c.sgn;
            novo.push(c);
          }
        }
      }
    }
    this.cand = novo;
    this.mapaSinal = mapa;
  };

  /* um passo fixo do mundo */
  Mundo.prototype.passoFixo = function (dt) {
    var L = this.linhas, i, k, l;
    var camb = this.combatentes;
    for (i = 0; i < camb.length; i++) camb[i].antes(dt, this);
    for (i = 0; i < L.length; i++) L[i].carretel(dt);
    if (this.passoN % AJ.SUBPASSOS_CAND === 0) {
      for (i = 0; i < L.length; i++) L[i].amostrarVento(this.vento, this.t);
      for (i = 0; i < camb.length; i++) camb[i].amostrarPipa(this.vento, this.t);
      this.reconstruirCandidatos();
    }
    for (i = 0; i < L.length; i++) L[i].predizer(dt);
    var cand = this.cand, nc = cand.length, dt2 = dt * dt;
    for (k = 0; k < nc; k++) { cand[k].lamN = 0; cand[k].pen = 0; cand[k].fric = 0; cand[k].ativo = false; }
    for (var it = 0; it < 6; it++) {
      for (i = 0; i < L.length; i++) L[i].resolverDist(dt);
      for (k = 0; k < nc; k++) this.resolverContato(cand[k], it, dt);
    }
    for (i = 0; i < L.length; i++) L[i].finalizar(dt);
    this.aplicarDesgaste(dt);
    for (i = 0; i < camb.length; i++) camb[i].depois(dt, this);
    this.verificarRupturas(dt);
    this.t += dt; this.passoN++;
  };

  /* restrição de contato de um lado só + atrito */
  Mundo.prototype.resolverContato = function (c, it, dt) {
    var A = c.a, B = c.b, i = c.i, j = c.j, i1 = i + 1, j1 = j + 1;
    if (i1 >= A.n || j1 >= B.n) return;
    var PXa = A.PX, PYa = A.PY, PZa = A.PZ, PXb = B.PX, PYb = B.PY, PZb = B.PZ;
    /* O cruzamento só vale se cair DENTRO dos dois segmentos (nas pontas a "altura" pela normal não significa nada
       e gerava contatos falsos de sinal oposto, que arrastavam uma linha através da outra). */
    var tax = PXa[i1] - PXa[i], tay = PYa[i1] - PYa[i], taz = PZa[i1] - PZa[i];
    var tbx = PXb[j1] - PXb[j], tby = PYb[j1] - PYb[j], tbz = PZb[j1] - PZb[j];
    var qa = tax * tax + tay * tay + taz * taz, qe = tbx * tbx + tby * tby + tbz * tbz;
    if (qa < 1e-12 || qe < 1e-12) return;
    var qb = tax * tbx + tay * tby + taz * tbz;
    var den = qa * qe - qb * qb;
    if (den < 1e-4 * qa * qe) return;                      // quase paralelas: sem contato de cruzamento
    var rx0 = PXa[i] - PXb[j], ry0 = PYa[i] - PYb[j], rz0 = PZa[i] - PZb[j];
    var qc = tax * rx0 + tay * ry0 + taz * rz0, qf = tbx * rx0 + tby * ry0 + tbz * rz0;
    var su = (qb * qf - qc * qe) / den, tu = (qb * su + qf) / qe;
    var TOL = 0.03;
    if (su < -TOL || su > 1 + TOL || tu < -TOL || tu > 1 + TOL) return;
    var s = su < 0 ? 0 : (su > 1 ? 1 : su), t = tu < 0 ? 0 : (tu > 1 ? 1 : tu);
    var cx = tay * tbz - taz * tby, cy = taz * tbx - tax * tbz, cz = tax * tby - tay * tbx;
    var cl = Math.sqrt(cx * cx + cy * cy + cz * cz);
    var nx = cx / cl, ny = cy / cl, nz = cz / cl;
    var g = -(rx0 * nx + ry0 * ny + rz0 * nz);             // distância assinada exata entre as duas retas
    if (c.sgn === 0) {
      if (Math.abs(g) > AJ.CAPTURA) return;
      c.sgn = g >= 0 ? 1 : -1;
      this.mapaSinal[c.key] = c.sgn;
    } else if (g * c.sgn > AJ.CAPTURA * 2.5) {            // separaram (do lado certo): esquece o lado
      c.sgn = 0; this.mapaSinal[c.key] = 0; return;
    }
    var sx = nx * c.sgn, sy = ny * c.sgn, sz = nz * c.sgn;
    var dmin = (A.d + B.d) * 0.5;
    var C = g * c.sgn - dmin;
    var Wa = A.W, Wb = B.W;
    var ca0 = 1 - s, ca1 = s, cb0 = 1 - t, cb1 = t;
    var wA = ca0 * ca0 * Wa[i] + ca1 * ca1 * Wa[i1], wB = cb0 * cb0 * Wb[j] + cb1 * cb1 * Wb[j1];
    var wsum = wA + wB;
    if (wsum < 1e-9) return;
    if (it === 0) {                                       // velocidade de deslizamento (antes de corrigir)
      var vax = (PXa[i] - A.X[i]) * ca0 + (PXa[i1] - A.X[i1]) * ca1, vay = (PYa[i] - A.Y[i]) * ca0 + (PYa[i1] - A.Y[i1]) * ca1, vaz = (PZa[i] - A.Z[i]) * ca0 + (PZa[i1] - A.Z[i1]) * ca1;
      var vbx = (PXb[j] - B.X[j]) * cb0 + (PXb[j1] - B.X[j1]) * cb1, vby = (PYb[j] - B.Y[j]) * cb0 + (PYb[j1] - B.Y[j1]) * cb1, vbz = (PZb[j] - B.Z[j]) * cb0 + (PZb[j1] - B.Z[j1]) * cb1;
      c.vrx = (vax - vbx) / dt; c.vry = (vay - vby) / dt; c.vrz = (vaz - vbz) / dt;
    }
    if (C < 0) {
      var lam = -C / wsum;
      c.lamN += lam; c.pen += -C; c.ativo = true;
      c.cs = s; c.ct = t;
      var ka = lam;
      PXa[i] -= Wa[i] * ca0 * sx * ka; PYa[i] -= Wa[i] * ca0 * sy * ka; PZa[i] -= Wa[i] * ca0 * sz * ka;
      PXa[i1] -= Wa[i1] * ca1 * sx * ka; PYa[i1] -= Wa[i1] * ca1 * sy * ka; PZa[i1] -= Wa[i1] * ca1 * sz * ka;
      PXb[j] += Wb[j] * cb0 * sx * ka; PYb[j] += Wb[j] * cb0 * sy * ka; PZb[j] += Wb[j] * cb0 * sz * ka;
      PXb[j1] += Wb[j1] * cb1 * sx * ka; PYb[j1] += Wb[j1] * cb1 * sy * ka; PZb[j1] += Wb[j1] * cb1 * sz * ka;
    }
    /* atrito de Coulomb (em posição): reduz o deslize tangencial até μ·penetração acumulada */
    if (c.pen > 0) {
      var mu = Math.sqrt(A.pote.friccao * B.pote.friccao);
      var rax = (PXa[i] - A.X[i]) * ca0 + (PXa[i1] - A.X[i1]) * ca1, ray = (PYa[i] - A.Y[i]) * ca0 + (PYa[i1] - A.Y[i1]) * ca1, raz = (PZa[i] - A.Z[i]) * ca0 + (PZa[i1] - A.Z[i1]) * ca1;
      var rbx = (PXb[j] - B.X[j]) * cb0 + (PXb[j1] - B.X[j1]) * cb1, rby = (PYb[j] - B.Y[j]) * cb0 + (PYb[j1] - B.Y[j1]) * cb1, rbz = (PZb[j] - B.Z[j]) * cb0 + (PZb[j1] - B.Z[j1]) * cb1;
      var rx = rax - rbx, ry = ray - rby, rz = raz - rbz;
      var rn = rx * sx + ry * sy + rz * sz;
      rx -= rn * sx; ry -= rn * sy; rz -= rn * sz;
      var rm = Math.sqrt(rx * rx + ry * ry + rz * rz);
      var perm = mu * c.pen - c.fric;
      if (rm > 1e-9 && perm > 0) {
        var amt = rm < perm ? rm : perm;
        c.fric += amt;
        var ux = rx / rm, uy = ry / rm, uz = rz / rm, kf = amt / wsum;
        PXa[i] -= Wa[i] * ca0 * ux * kf; PYa[i] -= Wa[i] * ca0 * uy * kf; PZa[i] -= Wa[i] * ca0 * uz * kf;
        PXa[i1] -= Wa[i1] * ca1 * ux * kf; PYa[i1] -= Wa[i1] * ca1 * uy * kf; PZa[i1] -= Wa[i1] * ca1 * uz * kf;
        PXb[j] += Wb[j] * cb0 * ux * kf; PYb[j] += Wb[j] * cb0 * uy * kf; PZb[j] += Wb[j] * cb0 * uz * kf;
        PXb[j1] += Wb[j1] * cb1 * ux * kf; PYb[j1] += Wb[j1] * cb1 * uy * kf; PZb[j1] += Wb[j1] * cb1 * uz * kf;
      }
    }
  };

  /* desgaste, cobertura, calor, creep e arrasto no chão */
  Mundo.prototype.aplicarDesgaste = function (dt) {
    var cand = this.cand, nc = cand.length, dt2 = dt * dt, k, L = this.linhas;
    var um = this.umidade, nAtivos = 0, Nmax = 0, smax = 0;
    for (k = 0; k < nc; k++) {
      var c = cand[k];
      if (!c.ativo) continue;
      var N = c.lamN / dt2;
      if (N < 0.02) continue;
      // velocidade tangencial relativa (a partir das velocidades FINAIS dos nós, no ponto de contato)
      var A = c.a, B = c.b, i = c.i, j = c.j;
      if (i + 1 >= A.n || j + 1 >= B.n) continue;
      var cs = c.cs, ct = c.ct;
      var tbx = B.X[j + 1] - B.X[j], tby = B.Y[j + 1] - B.Y[j], tbz = B.Z[j + 1] - B.Z[j];
      var tbl = Math.sqrt(tbx * tbx + tby * tby + tbz * tbz) || 1; tbx /= tbl; tby /= tbl; tbz /= tbl;
      var tax = A.X[i + 1] - A.X[i], tay = A.Y[i + 1] - A.Y[i], taz = A.Z[i + 1] - A.Z[i];
      var tal = Math.sqrt(tax * tax + tay * tay + taz * taz) || 1; tax /= tal; tay /= tal; taz /= tal;
      var vx = (A.VX[i] * (1 - cs) + A.VX[i + 1] * cs) - (B.VX[j] * (1 - ct) + B.VX[j + 1] * ct);
      var vy = (A.VY[i] * (1 - cs) + A.VY[i + 1] * cs) - (B.VY[j] * (1 - ct) + B.VY[j + 1] * ct);
      var vz = (A.VZ[i] * (1 - cs) + A.VZ[i + 1] * cs) - (B.VZ[j] * (1 - ct) + B.VZ[j + 1] * ct);
      var cxn = tay * tbz - taz * tby, cyn = taz * tbx - tax * tbz, czn = tax * tby - tay * tbx;
      var cln = Math.sqrt(cxn * cxn + cyn * cyn + czn * czn);
      if (cln > 0.02) { var vn = (vx * cxn + vy * cyn + vz * czn) / cln; vx -= vn * cxn / cln; vy -= vn * cyn / cln; vz -= vn * czn / cln; }
      var s = Math.sqrt(vx * vx + vy * vy + vz * vz);
      c.N = N; c.s = s;
      nAtivos++; if (N > Nmax) Nmax = N; if (s > smax) smax = s;
      if (s < 0.01) continue;
      this.desgastar(A, i, B, j, N, s, -(vx * tbx + vy * tby + vz * tbz) / s, dt, um);
      this.desgastar(B, j, A, i, N, s, (vx * tax + vy * tay + vz * taz) / s, dt, um);
      // calor: cada trecho recebe metade da potência de atrito
      var mu = (A.pote.friccao + B.pote.friccao) * 0.5;
      var Pw = mu * N * s * dt * AJ.KH * 0.5;
      A.calor[i] += Pw / (A.pote.d * A.pote.d);
      B.calor[j] += Pw / (B.pote.d * B.pote.d);
    }
    this.stats.contatos = nAtivos; this.stats.Nmax = Nmax; this.stats.smax = smax;
    // resfriamento, derretimento, creep por tensão alta e abrasão no chão
    var fr = Math.exp(-AJ.RESFRIA * dt);
    for (k = 0; k < L.length; k++) {
      var l = L[k], p = l.pote, Tm = AJ.TEMP_BASE + p.capTerm * AJ.TEMP_POR_PONTO;
      for (var q = 0; q < l.n - 1; q++) {
        l.calor[q] *= fr;
        if (l.calor[q] > Tm) l.integ[q] -= 1.5 * dt * (l.calor[q] / Tm);
        var res = l.resistenciaTrecho(q, um);
        var T = l.tens[q];
        if (T > 0.6 * res) l.integ[q] -= 0.5 * dt * (T / res - 0.6);
        if (l.Y[q] < 0.03 && l.Y[q + 1] < 0.03) {
          var gv = Math.sqrt(l.VX[q] * l.VX[q] + l.VZ[q] * l.VZ[q]);
          if (gv > 0.05) { l.integ[q] -= 0.0004 * gv * dt; l.cob[q] -= 0.03 * gv * dt; }
        }
        if (l.integ[q] < 0) l.integ[q] = 0;
        if (l.cob[q] < 0) l.cob[q] = 0;
      }
    }
  };

  /* desgaste do trecho i da linha A causado pelo trecho j da linha B; dirc = +1 quando B é "puxada" para a mão */
  Mundo.prototype.desgastar = function (A, i, B, j, N, s, dirc, dt, um) {
    var pa = A.pote, pb = B.pote;
    var cobB = B.cob[j];
    var dirF = 1;
    if (pb.direcional) dirF = AJ.DIR_FRACA + (1 - AJ.DIR_FRACA) * P.smooth(-0.25, 0.25, dirc);
    var abr = pb.abrBase + pb.abrCob * cobB * dirF * (1 - 0.5 * um * pb.umid);
    var fino = Math.pow(0.4 / (pb.d), 0.7);
    var dano = AJ.KW * N * s * dt * abr * fino / (Math.max(pa.resAbr, 0.5) * (pa.d));
    A.integ[i] -= dano;
    if (dano > 0) A.agr[i] = B.grupo;
    if (pa.abrCob > 0) {                                   // a cobertura de A também se gasta no atrito
      var dur = pa.durCob * (1 - 0.4 * um * pa.umid) + 0.5;
      A.cob[i] -= AJ.KC * N * s * dt / dur;
    }
  };

  /* rompe trechos que passaram do limite; devolve eventos */
  Mundo.prototype.verificarRupturas = function (dt) {
    var L = this.linhas;
    for (var k = 0; k < L.length; k++) {
      var l = L[k];
      for (var q = 0; q < l.n - 1; q++) {
        var res = l.resistenciaTrecho(q, this.umidade);
        var porTensao = l.tens[q] > res;
        var porDesgaste = l.integ[q] < 0.04;
        if (!porTensao && !porDesgaste) continue;
        var causa = (porDesgaste || l.integ[q] < 0.85) ? 'corte' : 'tensao';
        var agr = l.agr[q];
        var B = l.dividir(q);
        this.linhas.push(B);
        // o lado da pipa fica solto no ar; o lado da mão continua com o dono
        for (var m = 0; m < this.combatentes.length; m++) this.combatentes[m].aoCortar(l, B, causa, agr, this);
        this.eventos.push({ tipo: 'corte', t: this.t, causa: causa, linha: l.pote.id, grupo: l.grupo, agressor: agr, seg: q, metros: l.comp });
        break;                                             // um corte por linha por passo
      }
    }
  };

  /* avança o relógio com passo fixo; devolve quantos passos rodou */
  Mundo.prototype.avancar = function (dtReal) {
    this.acum += Math.min(dtReal, 0.1);
    var n = 0;
    while (this.acum >= this.dtFixo && n < 12) { this.passoFixo(this.dtFixo); this.acum -= this.dtFixo; n++; }
    return n;
  };

  P.Mundo = Mundo;
})();
