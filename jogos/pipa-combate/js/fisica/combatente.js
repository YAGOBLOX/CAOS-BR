/* PIPA · combatente: um pipeiro (jogador ou robô) = mão + pote de linha + pipa.
   - a mão tem posição e velocidade (vêm do jogador em primeira pessoa ou do robô);
   - o carretel solta (+) ou recolhe (-) linha;
   - o PUXÃO ("desbicar") é um movimento rápido da mão para trás que estala a linha e vira a pipa;
   - depois de um corte a pipa fica com o pedaço da linha preso a ela e a mão fica com o pote. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  function Combatente(mundo, o) {
    this.mundo = mundo;
    this.id = o.id != null ? o.id : mundo.combatentes.length + 1;
    this.nome = o.nome || ('Pipeiro ' + this.id);
    this.pote = o.pote;
    this.def = o.pipa || P.Pipas.teste;
    this.maoBase = o.mao.slice();                  // posição de repouso da mão
    this.maoPos = o.mao.slice(); this.maoVel = [0, 0, 0];
    this.puxaDir = [0, 0, 1];                      // direção do puxão (unitária, mundo)
    this.puxaT = 0; this.puxaDur = 0.28; this.puxaForca = 2.5;   // curso (m) e duração (s) do puxão
    this.vCarr = 0;                                // velocidade atual do carretel (suavizada)
    this.entrada = { carretel: 0, puxao: false };
    this.pend = 0;                                 // linha a soltar (+) ou recolher (−) ainda por fazer, em metros (um gesto = uma quantidade fixa)
    this.giroDir = 1; this.giroT = 0; this.tSolta = 0; this.tDesb = 0;   // giro da pipa: desbicadas somadas a linha solta
    this.tSolto = 0; this.arrancoK = 1.8;
    this.metros = o.metros || 60;
    this.vivo = true;
    this.estado = 'voando';                        // voando | cortada | caida
    this.cortes = 0; this.sofreu = 0;

    // pipa no ar, de frente para o vento
    var wd = [mundo.vento.dx, 0, mundo.vento.dz];
    var elev = o.elevacao != null ? o.elevacao : 0.65;   // ângulo da linha acima do horizonte
    var dirL = [wd[0] * Math.cos(elev), Math.sin(elev), wd[2] * Math.cos(elev)];
    var pos = [o.mao[0] + dirL[0] * this.metros, o.mao[1] + dirL[1] * this.metros, o.mao[2] + dirL[2] * this.metros];
    this.pipa = new P.Pipa(this.def, pos, this.orientacaoInicial(wd));
    var cab = this.pipa.pontoCabresto([0, 0, 0]);
    this.linha = new P.LinhaSim(this.pote, { grupo: this.id });
    this.linha.iniciar(cab, this.maoPos.slice(), this.metros * 1.001);
    this.linha.cab = cab; this.linha.mao = this.maoPos.slice();
    this.linhaPipa = this.linha;                   // trecho preso à pipa
    this.linhaMao = this.linha;                    // trecho preso à mão (com o carretel)
    mundo.addLinha(this.linha);
    mundo.combatentes.push(this);
    this.ultimaTensaoPipa = 0;
  }

  Combatente.prototype.orientacaoInicial = function (wd) {
    var a = 0.55;                                  // ângulo de ataque inicial
    var up = [0, 1, 0];
    var ez = [-Math.sin(a) * wd[0], -Math.cos(a), -Math.sin(a) * wd[2]];
    var ey = [-Math.cos(a) * wd[0], Math.sin(a), -Math.cos(a) * wd[2]];
    var ex = P.v3.cross(ey, ez);
    return P.q.deEixos(ex, ey, ez);
  };

  /* chamada antes de cada passo físico */
  Combatente.prototype.antes = function (dt, mundo) {
    // mão: base + puxão (movimento para trás e volta) + entrada do carretel
    var puxo = 0, vp = 0;
    if (this.entrada.puxao && this.puxaT <= 0.06) {
      this.puxaT = this.puxaDur; this.entrada.puxao = false;
      // o puxão segue meio a meio a direção da linha (a mão se afasta da pipa) e o "para trás" horizontal
      var pp = this.pipa.p, dx = this.maoPos[0] - pp[0], dy = this.maoPos[1] - pp[1], dz = this.maoPos[2] - pp[2];
      var l3 = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, l2 = Math.sqrt(dx * dx + dz * dz) || 1;
      var ux = 0.5 * dx / l3 + 0.5 * dx / l2, uy = 0.5 * dy / l3, uz = 0.5 * dz / l3 + 0.5 * dz / l2;
      var ln = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
      this.puxaDir = [ux / ln, uy / ln, uz / ln];
    }
    if (this.puxaT > 0) {
      var u = 1 - this.puxaT / this.puxaDur;               // 0..1
      var f = Math.sin(Math.PI * u);                       // vai e volta suave
      var df = Math.PI * Math.cos(Math.PI * u) / this.puxaDur;
      puxo = f * this.puxaForca; vp = df * this.puxaForca;
      this.puxaT -= dt;
    }
    var p = this.puxaDir;
    var nx = this.maoBase[0] + p[0] * puxo, ny = this.maoBase[1] + p[1] * puxo, nz = this.maoBase[2] + p[2] * puxo;
    this.maoVel[0] = (nx - this.maoPos[0]) / dt; this.maoVel[1] = (ny - this.maoPos[1]) / dt; this.maoVel[2] = (nz - this.maoPos[2]) / dt;
    this.maoPos[0] = nx; this.maoPos[1] = ny; this.maoPos[2] = nz;

    // gestos: cada um vira uma quantidade fixa de linha; o carretel desacelera até zerar
    if (this.tSolta > 0) this.tSolta -= dt;
    if (this.tDesb > 0) this.tDesb -= dt;
    if (this.latT > 0) { this.latT -= dt; var q = this.pipa, vl = this.latAc; q.p[0] += vl[0] * dt; q.p[1] += vl[1] * dt; q.p[2] += vl[2] * dt; q.v[0] = q.v[0] * 0.8 + vl[0] * 0.2; q.v[1] = q.v[1] * 0.8 + vl[1] * 0.2; q.v[2] = q.v[2] * 0.8 + vl[2] * 0.2; }
    if (this.tDesb > 0 && !(this.giroT > 0) && this.pipa) { var ka = Math.exp(-14 * dt), ww = this.pipa.w; ww[0] *= ka; ww[1] *= ka; ww[2] *= ka; }   // desbicada comum: não deixa a pipa rodar
    this.pipa.arranco = this.tDesb > 0 ? this.arrancoK * Math.min(1, this.tDesb / 0.35) : 0;
    if (this.giroT > 0) this.giroT -= dt;
    if (this.pend !== 0) {
      var dirp = this.pend > 0 ? 1 : -1, vm = this.pend > 0 ? 14 : 8.5 * Math.max(0.3, 1 - 1.3 * this.fracTensao()), vt = Math.min(vm, Math.sqrt(2 * 30 * Math.abs(this.pend)) + 0.6);
      this.entrada.carretel = dirp * vt / (this.pend > 0 ? 14 : 9);   // soltar até 9 m/s e recolher até 3 m/s no carretel
      this.pend -= this.vCarr * dt;
      if (this.pend * dirp <= 0.02) { this.pend = 0; this.entrada.carretel = 0; }
    }
    var lm = this.linhaMao;
    if (lm) {
      lm.mao = this.maoPos; lm.maoV = this.maoVel;
      // carretel com limite humano: recolhe até 3 m/s (puxando linha mão sobre mão), solta até 9 m/s; rampa de 14 m/s²
      var alvo = this.entrada.carretel > 0 ? this.entrada.carretel * 14 : this.entrada.carretel * 9;
      var dv = alvo - this.vCarr, mx = 45 * dt;
      this.vCarr += dv > mx ? mx : (dv < -mx ? -mx : dv);
      lm.vCarretel = this.vCarr;
    }
    var lp = this.linhaPipa;
    if (lp && lp.prendePipa) {
      this.pipa.pontoCabresto(lp.cab); this.pipa.velCabresto(lp.cabV);
    }
  };

  /* fração da resistência da linha em uso agora (0..1): gestos suavizam quando a linha já está no limite */
  Combatente.prototype.fracTensao = function () {
    var fb = this.linhaMao ? this.linhaMao.fb : this.pote.fb * 9.81, f = this.ultimaTensaoPipa / (fb || 1);
    return Math.max(0, Math.min(1, f));
  };
  Combatente.prototype.limitarGiro = function (max) {
    var w = this.pipa.w, l = Math.sqrt(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]);
    if (l > max) { var k = max / l; w[0] *= k; w[1] *= k; w[2] *= k; }
  };
  /* SOLTAR: um gesto de baixo para cima solta uma quantidade pequena de linha */
  Combatente.prototype.soltarGesto = function (dir) {
    this.pend = Math.min(this.pend, 0) + 7.0; this.tSolta = 1.3;
    this.tDesb = 0; this.latT = 0; this.qRef = null; this.pipa.acLat = null;   // soltar libera a pipa de qualquer trava da desbicada
    // a pipa "corre" para longe da mão quando a linha é solta
    var pp = this.pipa, dx = pp.p[0] - this.maoPos[0], dy = pp.p[1] - this.maoPos[1], dz = pp.p[2] - this.maoPos[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    pp.v[0] += dx / l * 1.6; pp.v[1] += dy / l * 1.6; pp.v[2] += dz / l * 1.6;
    if (dir) this.giroDir = dir;
  };
  /* PUXAR: um gesto de cima para baixo é uma puxada (recolhe um pouco e a mão vai para trás, devagar) */
  Combatente.prototype.puxarGesto = function (dir) {
    var suave = Math.max(0.3, 1 - 1.2 * this.fracTensao());
    this.pend = Math.max(this.pend, 0) - 6.5 * suave;
    this.latT = 0; this.qRef = null;
    // a pipa vem na direção da mão a cada puxada
    var q = this.pipa, ex = this.maoPos[0] - q.p[0], ey = this.maoPos[1] - q.p[1], ez = this.maoPos[2] - q.p[2], el = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1;
    q.v[0] += ex / el * 2.0 * suave; q.v[1] += ey / el * 2.0 * suave + 0.8 * suave; q.v[2] += ez / el * 2.0 * suave;
    this.puxaDur = 0.55; this.puxaForca = 1.0 * suave; this.entrada.puxao = true; this.puxaTipo = 'puxar';
    var pp = this.pipa;
    if (this.giroT > 0 || this.tDesb > 0) {          // puxar durante giro/desbicada segue a direção do movimento
      var d = this.giroDir, lx = pp.R[0], ly = pp.R[3], lz = pp.R[6];
      pp.v[0] += lx * d * 1.8 * suave; pp.v[1] += ly * d * 1.8 * suave + 0.4; pp.v[2] += lz * d * 1.8 * suave;
      pp.w[0] += pp.R[2] * d * 1.8; pp.w[1] += pp.R[5] * d * 1.8; pp.w[2] += pp.R[8] * d * 1.8;
      this.limitarGiro(5.5);
      this.giroT = Math.max(this.giroT, 0.8);
    }
  };
  /* DESBICAR: cada toque é uma desbicada: a mão dá um tranco e a pipa estala (dá um "tranco" para o lado e mergulha);
     se a linha acabou de ser solta, ela GIRA no sentido do giro */
  Combatente.prototype.desbicarGesto = function (dir) {
    var forte = this.tSolta > 0 ? 1 : 0, pp0 = this.pipa;
    if (!forte) {
      if (!(this.tDesb > 0) || !this.posRef) this.posRef = pp0.p.slice();
      var hx0 = pp0.p[0] - this.maoPos[0], hz0 = pp0.p[2] - this.maoPos[2], hl0 = Math.sqrt(hx0 * hx0 + hz0 * hz0) || 1;
      var off = (pp0.p[0] - this.posRef[0]) * (hz0 / hl0) + (pp0.p[2] - this.posRef[2]) * (-hx0 / hl0);
      this.giroDir = Math.abs(off) > 1.2 ? (off > 0 ? -1 : 1) : -(this.giroDir || 1);   // alterna, e se afastou do centro volta para ele
    }   // desbicada comum: ignora a direção do toque e alterna sempre
    else if (dir) this.giroDir = dir;
    if (false) ;   // toques seguidos: a pipa balança para um lado e para o outro (sobe em zigue-zague)
    var suave = Math.max(0.35, 1 - 1.3 * this.fracTensao()), pp = this.pipa, d = this.giroDir;
    if (!(this.tDesb > 0) || !this.qRef) this.qRef = pp.q.slice();   // começo de uma sequência de toques: guarda a postura
    this.puxaDur = 0.26; this.puxaForca = 1.6 * suave; this.entrada.puxao = true; this.tDesb = 0.7; this.puxaTipo = 'desbicar';
    if (!forte) {
      // desbicada comum: a pipa é puxada para o lado (um toque para cada lado, em zigue-zague), sem girar, e segue subindo
      // lateral = horizontal, perpendicular à direção mão→pipa (não depende da inclinação da pipa)
      var hx = pp.p[0] - this.maoPos[0], hz = pp.p[2] - this.maoPos[2], hl = Math.sqrt(hx * hx + hz * hz) || 1, lx = hz / hl, ly = 0, lz = -hx / hl, ll = 1;
      this.latAc = [lx / ll * d * 12 * suave, ly / ll * d * 12 * suave + 5 * suave, lz / ll * d * 12 * suave]; this.latT = 0.25; this.tDesb = 1.0;
      pp.w[0] *= 0.2; pp.w[1] *= 0.2; pp.w[2] *= 0.2;
      this.giroT = 0;
      return;
    }
    // desbicar logo depois de soltar linha: a pipa GIRA
    var dx = this.maoPos[0] - pp.p[0], dy = this.maoPos[1] - pp.p[1], dz = this.maoPos[2] - pp.p[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    pp.v[0] += dx / l * 2.2 * suave + pp.R[0] * d * 3; pp.v[1] += dy / l * 2.2 * suave + pp.R[3] * d * 3; pp.v[2] += dz / l * 2.2 * suave + pp.R[6] * d * 3;
    pp.w[0] += pp.R[2] * d * 4.4; pp.w[1] += pp.R[5] * d * 4.4; pp.w[2] += pp.R[8] * d * 4.4;
    pp.v[1] += 2.4 * suave;
    this.limitarGiro(5.5);
    if (forte) this.giroT = 1.2;
  };

  Combatente.prototype.amostrarPipa = function (vento, t) {
    vento.amostra(this.pipa.p[0], this.pipa.p[1], this.pipa.p[2], t, this.pipa.vento);
  };

  /* chamada depois da física das linhas: aplica a força da linha na pipa */
  Combatente.prototype.depois = function (dt, mundo) {
    var lp = this.linhaPipa, F = null;
    if (lp && lp.prendePipa && lp.n > 1) {
      var T = -lp.lam[0] / (dt * dt);
      if (T < 0) T = 0;
      var d = lp.direcaoNaPipa([0, 0, 0]);
      F = [d[0] * T, d[1] * T, d[2] * T];
      this.ultimaTensaoPipa = T;
    } else this.ultimaTensaoPipa = 0;
    if (this.estado === 'cortada' || (this.linhaPipa !== this.linhaMao)) this.pipa.pesoExtra = Math.min(4, this.pipa.pesoExtra + dt * 1.2);
    else this.pipa.pesoExtra = 0;
    this.pipa.passo(dt, F);
    // desbicada comum: a pipa mantém a postura que tinha (balança de lado, mas não rola nem gira)
    if (this.tDesb > 0 && !(this.giroT > 0) && this.qRef) {
      var qp = this.pipa.q, qr = this.qRef, dot = qp[0] * qr[0] + qp[1] * qr[1] + qp[2] * qr[2] + qp[3] * qr[3], sg = dot < 0 ? -1 : 1, kk = Math.min(1, 14 * dt), nn = 0, i;
      for (i = 0; i < 4; i++) { qp[i] = qp[i] * (1 - kk) + qr[i] * sg * kk; nn += qp[i] * qp[i]; }
      nn = 1 / Math.sqrt(nn); for (i = 0; i < 4; i++) qp[i] *= nn;
      this.pipa.R = P.q.matriz(qp); this.pipa.w[0] = this.pipa.w[1] = this.pipa.w[2] = 0;
    }
    if (this.estado === 'voando' && this.pipa.noChao && this.pipa.p[1] < 0.5) this.estado = 'caida';
    else if (this.estado === 'caida' && !this.pipa.noChao) this.estado = this.linhaPipa === this.linhaMao ? 'voando' : 'cortada';
  };

  Combatente.prototype.aoCortar = function (a, b, causa, agressor, mundo) {
    if (a !== this.linhaPipa && a !== this.linhaMao) return;
    if (a === this.linhaPipa && a === this.linhaMao) {     // corte da linha inteira
      this.linhaPipa = a; this.linhaMao = b;
      this.estado = 'cortada'; this.sofreu++;
      b.vCarretel = 0;
      var ag = mundo.combatentes.filter(function (c) { return c.id === agressor; })[0];
      if (ag) ag.cortes++;
    }
  };

  Combatente.prototype.metrosSolta = function () { return this.linhaMao ? this.linhaMao.comp : 0; };

  /* elevação e distância da pipa até a mão, para HUD */
  Combatente.prototype.telemetria = function () {
    var p = this.pipa.p, m = this.maoPos;
    var dx = p[0] - m[0], dy = p[1] - m[1], dz = p[2] - m[2];
    var h = Math.sqrt(dx * dx + dz * dz);
    var v = this.pipa.v;
    return { dist: Math.sqrt(dx * dx + dy * dy + dz * dz), altura: p[1], elev: Math.atan2(dy, h), vel: Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]),
      tensao: this.ultimaTensaoPipa, tensaoMao: this.linhaMao ? this.linhaMao.tensaoMao() : 0, alfa: this.pipa.alfa,
      linha: this.linhaMao ? this.linhaMao.comp : 0, restante: this.linhaMao ? this.linhaMao.restante : 0 };
  };

  P.Combatente = Combatente;
})();
