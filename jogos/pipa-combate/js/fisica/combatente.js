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
    if (this.entrada.puxao && this.puxaT <= 0) {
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

    var lm = this.linhaMao;
    if (lm) {
      lm.mao = this.maoPos; lm.maoV = this.maoVel;
      // carretel com limite humano: recolhe até 3 m/s (puxando linha mão sobre mão), solta até 9 m/s; rampa de 14 m/s²
      var alvo = this.entrada.carretel > 0 ? this.entrada.carretel * 9 : this.entrada.carretel * 3;
      var dv = alvo - this.vCarr, mx = 14 * dt;
      this.vCarr += dv > mx ? mx : (dv < -mx ? -mx : dv);
      lm.vCarretel = this.vCarr;
    }
    var lp = this.linhaPipa;
    if (lp && lp.prendePipa) {
      this.pipa.pontoCabresto(lp.cab); this.pipa.velCabresto(lp.cabV);
    }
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
    this.pipa.passo(dt, F);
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
