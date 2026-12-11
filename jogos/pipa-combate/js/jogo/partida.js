/* PIPA · partida no parque: jogador em primeira pessoa (C troca para terceira pessoa), robô adversário,
   avisos de corte com som e HUD enxuto. O vento é fixo. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};
  var RAD = Math.PI / 180, T = P.Terreno;
  var VENTO = { vel: 6, rajada: 0.25 };                     // ~22 km/h, constante em todas as partidas

  function Partida(canvas, cfg) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.cfg = cfg;
    this.cena = new P.Cena({ seed: 11 });
    this.cam = new P.Camera();
    this.jog = { x: 0, z: 0, yaw: 0, pitch: 0.42, vx: 0, vz: 0, bob: 0, fase: 0, offYaw: 0, trYaw: 0 };
    this.terceira = false;
    this.pausado = false;
    this.t = 0; this.shake = 0; this.dica = 12; this.caiu = false;
    this.reiniciar();
  }

  /* alvos das mãos (camera-relativos): direita guia a linha, esquerda segura o pote */
  function maos(eye, yaw, pitch, D, E) {
    var cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    var f = [sy * cp, sp, cy * cp], r = [cy, 0, -sy], u = [-sy * sp, cp, -cy * sp];
    for (var i = 0; i < 3; i++) {
      D[i] = eye[i] + f[i] * 0.52 + r[i] * 0.13 - u[i] * 0.14;
      E[i] = eye[i] + f[i] * 0.50 - r[i] * 0.15 - u[i] * 0.22;
    }
  }

  Partida.prototype.olho = function () {
    var j = this.jog, gy = T.altura(j.x, j.z), amp = Math.min(1, Math.hypot(j.vx, j.vz) / 3);
    return [j.x, gy + 1.65 + Math.sin(j.bob * 2) * 0.03 * amp - (this.eu ? 0.04 * this.puxaVis() : 0), j.z];
  };

  Partida.prototype.puxaVis = function () {
    var c = this.eu; return c && c.puxaT > 0 ? Math.sin(Math.PI * (1 - c.puxaT / c.puxaDur)) : 0;
  };

  Partida.prototype.maoMundo = function () {
    var j = this.jog, D = [0, 0, 0], E = [0, 0, 0];
    maos(this.olho(), j.yaw, j.pitch, D, E); return D;
  };

  Partida.prototype.novoRobo = function () {
    var lista = P.Linhas.lista.filter(function (p) { return !p.proibida && p.fb >= 6; });
    var pote = lista[Math.floor(Math.random() * lista.length)];
    var x = 26, z = 0, D = [0, 0, 0], E = [0, 0, 0], eye = [x, T.altura(x, z) + 1.65, z];
    maos(eye, 0, 0.5, D, E);
    var rb = new P.Combatente(this.mundo, { id: 2, nome: 'Robô', pote: pote, mao: D, metros: this.cfg.metros, elevacao: 0.65, pipa: this.pipaRobo });
    this.robo = { c: rb, x: x, z: z, yaw: 0, pitch: 0.5, fase: 0, vx: 0, vz: 0, tAcao: 2 + Math.random() * 2, dirLat: 1, tMorto: 0, cor: 1 + Math.floor(Math.random() * 3), pote: pote };
  };

  Partida.prototype.reiniciar = function () {
    var c = this.cfg;
    this.mundo = new P.Mundo({ vento: { vel: VENTO.vel, dir: 0, rajada: VENTO.rajada, seed: 7 }, umidade: 0 });
    this.mundo.vento.dx = 0; this.mundo.vento.dz = 1;
    var v = P.Pipas.variantes, L = P.Pipas.lista;
    this.cores = {}; this.cores[1] = c.cores || v[(c.corPipa || 0) % v.length].cores;
    this.pipaRobo = L[Math.floor(Math.random() * L.length)];
    this.jog.x = 0; this.jog.z = 0; this.jog.yaw = 0; this.jog.pitch = 0.45;
    this.eu = new P.Combatente(this.mundo, { id: 1, nome: 'Você', pote: c.pote, mao: this.maoMundo(), metros: c.metros, elevacao: 0.65, pipa: c.pipa });
    this.robo = null;
    if (c.robo) { this.novoRobo(); this.cores[2] = v[Math.floor(Math.random() * v.length)].cores; if (this.cores[2] === this.cores[1]) this.cores[2] = v[(v.indexOf(this.cores[1]) + 2) % v.length].cores; }
    this.evIdx = 0; this.msgs = []; this.banner = null;
    this.placar = { cortou: 0, perdeu: 0 };
    this.olharPara(this.eu.pipa.p); this.jog.offYaw = 0; this.jog.trYaw = this.jog.yaw;
  };

  Partida.prototype.olharPara = function (q) {
    var j = this.jog, dx = q[0] - j.x, dy = q[1] - 1.65, dz = q[2] - j.z;
    j.yaw = Math.atan2(dx, dz); j.pitch = Math.max(-0.3, Math.min(0.42, Math.atan2(dy, Math.sqrt(dx * dx + dz * dz))));
  };

  Partida.prototype.relancar = function () {
    var antigo = this.eu, m = this.mundo; this.caiu = false;
    m.linhas = m.linhas.filter(function (l) { return l.grupo !== 1; });
    m.combatentes = m.combatentes.filter(function (c) { return c !== antigo; });
    this.cena.rabiolas[1] = null;
    this.eu = new P.Combatente(m, { id: 1, nome: 'Você', pote: this.cfg.pote, mao: this.maoMundo(), metros: Math.min(this.cfg.metros, 60), elevacao: 0.6, pipa: this.cfg.pipa });
    this.olharPara(this.eu.pipa.p);
    this.aviso('Pipa no ar!', '#9be15d');
  };

  Partida.prototype.relancarRobo = function () {
    var m = this.mundo, antigo = this.robo.c;
    m.linhas = m.linhas.filter(function (l) { return l.grupo !== 2; });
    m.combatentes = m.combatentes.filter(function (c) { return c !== antigo; });
    this.cena.rabiolas[2] = null;
    this.novoRobo();
  };

  Partida.prototype.aviso = function (txt, cor) { this.msgs.push({ t: 2.6, txt: txt, cor: cor || '#fff' }); if (this.msgs.length > 3) this.msgs.shift(); };

  Partida.prototype.passo = function (dt) {
    var E = P.Entrada, e = E.ler(), j = this.jog, m = this.mundo;
    if (e.pausa) { this.pausado = !this.pausado; if (this.aoPausa) this.aoPausa(this.pausado); }
    if (this.pausado) { E.consumir(); return; }
    if (e.camera) this.terceira = !this.terceira;
    // câmera: segue a própria pipa; arrastar para os lados desloca o olhar e ele volta sozinho ao soltar
    var K = this.eu.pipa.p, kdx = K[0] - j.x, kdz = K[2] - j.z, kd = Math.sqrt(kdx * kdx + kdz * kdz);
    var trY = Math.atan2(kdx, kdz), trP = Math.atan2(K[1] - 1.65, Math.max(3, kd)) - 0.12;
    trP = Math.max(-0.1, Math.min(0.95, (trP + 0.12) * 0.72 - 0.08));
    if (this.eu.estado !== 'voando') trP = Math.min(trP, 0.15);
    j.offYaw *= Math.exp(-dt * 2);
    var dY = ang(trY - j.trYaw); j.trYaw += dY * Math.min(1, dt * 3.2);
    var yawAlvo = j.trYaw + j.offYaw, dd = ang(yawAlvo - j.yaw); j.yaw += dd * Math.min(1, dt * 12);
    j.pitch += (trP - j.pitch) * Math.min(1, dt * 3.5);
    // andar
    var vel = e.correr ? 5.6 : 2.4, cy = Math.cos(j.yaw), sy = Math.sin(j.yaw);
    var alvoX = (sy * e.mz + cy * e.mx) * vel, alvoZ = (cy * e.mz - sy * e.mx) * vel;
    var a = Math.min(1, dt * 7);
    j.vx += (alvoX - j.vx) * a; j.vz += (alvoZ - j.vz) * a;
    j.x = Math.max(-170, Math.min(170, j.x + j.vx * dt)); j.z = Math.max(-170, Math.min(170, j.z + j.vz * dt));
    var sp = Math.sqrt(j.vx * j.vx + j.vz * j.vz); j.bob += sp * dt * 1.9; j.fase += sp * dt * 3.1;
    // mão e controles do carretel
    var eu = this.eu;
    eu.maoBase = this.maoMundo();
    // cada gesto = um comando individual
    if (e.soltar) eu.soltarGesto(e.dirGesto);
    if (e.puxar) eu.puxarGesto(e.dirGesto);
    if (e.desbicar) { eu.desbicarGesto(e.dirGesto); P.Som.puxao(); }
    this.caiu = eu.estado === 'caida' || eu.estado === 'cortada';
    document.body.classList.toggle('caida', this.caiu);
    if (e.relancar) this.relancar();
    if (this.robo) this.pensarRobo(dt);
    m.avancar(dt);
    this.t += dt;
    this.processarEventos();
    E.consumir();
    // som
    P.Som.serrando(Math.min(1, this.cena.nivelSerra / 5));
    P.Som.ventoNivel(VENTO.vel);
    this.shake = Math.max(0, this.shake - dt * 1.6);
    this.dica = Math.max(0, this.dica - dt);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }
    for (var i = this.msgs.length - 1; i >= 0; i--) { this.msgs[i].t -= dt; if (this.msgs[i].t <= 0) this.msgs.splice(i, 1); }
  };

  function ang(d) { return Math.atan2(Math.sin(d), Math.cos(d)); }

  /* robô: anda de um lado para o outro tentando cruzar a linha da sua pipa e dá puxões */
  Partida.prototype.pensarRobo = function (dt) {
    var r = this.robo, c = r.c, eu = this.eu;
    if (c.estado !== 'voando') {
      c.entrada.carretel = -1; r.tMorto += dt; r.vx *= 0.9; r.vz *= 0.9;
      if (r.tMorto > 6) { this.relancarRobo(); return; }
    } else {
      r.tAcao -= dt;
      var alvoX = eu.pipa.p[0] + (r.dirLat > 0 ? 7 : -7), dx = alvoX - c.pipa.p[0];
      // anda devagar e dá linha quando a tensão sobe, para não arrebentar a própria linha
      var tel = c.telemetria(), fr = tel.tensao / (c.linhaMao ? c.linhaMao.fb : 1e9);
      var vmax = Math.min(1.8, this.t * 0.5), passo = Math.max(-vmax, Math.min(vmax, dx * 0.3));
      if (fr > 0.5) passo = 0; else if (fr > 0.35) passo *= 0.4;
      var nx = Math.max(-70, Math.min(70, r.x + passo * dt));
      r.vx = (nx - r.x) / dt; r.vz = 0; r.x = nx;
      var dh = (eu.pipa.p[1] + 6) - c.pipa.p[1];
      c.entrada.carretel = fr > 0.45 ? 1 : (dh > 6 ? -1 : (dh < -6 ? 1 : 0));
      if (r.tAcao <= 0) { c.entrada.puxao = true; r.tAcao = 2.5 + Math.random() * 3; if (Math.random() < 0.35) r.dirLat = -r.dirLat; }
      c.puxaForca = 2.5;
    }
    r.fase += Math.hypot(r.vx, r.vz) * dt * 3.1;
    // olha para a própria pipa
    var K = c.pipa.p, ddx = K[0] - r.x, ddz = K[2] - r.z;
    r.yaw += ang(Math.atan2(ddx, ddz) - r.yaw) * Math.min(1, dt * 4);
    r.pitch += (Math.max(0.1, Math.min(1.0, Math.atan2(K[1] - 1.65, Math.hypot(ddx, ddz)))) - r.pitch) * Math.min(1, dt * 4);
    r.eye = [r.x, T.altura(r.x, r.z) + 1.65, r.z];
    r.D = [0, 0, 0]; r.E = [0, 0, 0]; maos(r.eye, r.yaw, r.pitch, r.D, r.E);
    c.maoBase = r.D.slice();
  };

  Partida.prototype.processarEventos = function () {
    var ev = this.mundo.eventos;
    while (this.evIdx < ev.length) {
      var e = ev[this.evIdx++];
      if (e.grupo === 1) {
        this.placar.perdeu++; this.shake = 0.7;
        this.banner = { t: 0, dur: 2.8, tipo: 'perdeu', txt: e.causa === 'corte' ? 'LINHA CORTADA!' : 'ARREBENTOU!', sub: 'Aperte R para soltar outra pipa' };
        P.Som.perdeu();
      } else if (e.grupo === 2) {
        if (e.agressor === 1) {
          this.placar.cortou++; this.shake = 0.8;
          this.banner = { t: 0, dur: 2.6, tipo: 'ganhou', txt: 'CORTOU!', sub: 'Você cortou a pipa do robô · ' + (this.robo ? this.robo.pote.nome : '') };
          P.Som.corte();
        } else this.aviso('A linha do robô arrebentou', '#cfd8ff');
      }
    }
  };

  /* ───── desenho ───── */
  Partida.prototype.redimensionar = function () {
    var cv = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2) * (P.escalaRes || 1);
    var w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    this.dpr = dpr; this.W = w; this.H = h;
  };

  Partida.prototype.estJogador = function (eye, Dvis, E, pul) {
    var j = this.jog;
    return { x: j.x, z: j.z, yaw: j.yaw, pitch: j.pitch, fase: j.fase, vx: j.vx, vz: j.vz, olho: eye, maoD: Dvis, maoE: E, puxa: pul, cor: P.Humano.CORES[0], corLinha: this.eu.pote.cor };
  };

  Partida.prototype.desenhar = function (dt) {
    this.redimensionar();
    var ctx = this.ctx, j = this.jog, cam = this.cam, eu = this.eu, i;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    var eye = this.olho(), pul = this.puxaVis(), D = [0, 0, 0], E = [0, 0, 0];
    maos(eye, j.yaw, j.pitch, D, E);
    // a mão desenhada vai um pouco para trás no puxão (a física é a da mão de verdade)
    var pd = eu.puxaDir, Dvis = [D[0] + pd[0] * 0.34 * pul, D[1] + pd[1] * 0.34 * pul, D[2] + pd[2] * 0.34 * pul];
    if (eu.linhaMao) eu.linhaMao.maoVis = Dvis;
    if (eu.linhaPipa && eu.linhaPipa !== eu.linhaMao) eu.linhaPipa.maoVis = null;
    var pessoas = [];
    if (this.robo) {
      var r = this.robo, rr = r.c;
      if (r.D) {
        var rp = rr.puxaT > 0 ? Math.sin(Math.PI * (1 - rr.puxaT / rr.puxaDur)) : 0, rd = rr.puxaDir;
        var rD = [r.D[0] + rd[0] * 0.34 * rp, r.D[1] + rd[1] * 0.34 * rp, r.D[2] + rd[2] * 0.34 * rp];
        if (rr.linhaMao) rr.linhaMao.maoVis = rD;
        if (rr.linhaPipa && rr.linhaPipa !== rr.linhaMao) rr.linhaPipa.maoVis = null;
        pessoas.push({ est: { x: r.x, z: r.z, yaw: r.yaw, pitch: r.pitch, fase: r.fase, vx: r.vx, vz: r.vz, olho: r.eye, maoD: rD, maoE: r.E, puxa: rp, cor: P.Humano.CORES[r.cor], corLinha: r.pote.cor }, opt: {} });
      }
    }
    if (this.terceira) pessoas.push({ est: this.estJogador(eye, Dvis, E, pul), opt: {} });
    // câmera
    var fov = (eu.puxaT > 0 ? 72 : 70) * RAD;
    if (this.terceira) {
      var cp = Math.cos(j.pitch), sp = Math.sin(j.pitch), cy = Math.cos(j.yaw), sy = Math.sin(j.yaw);
      var cx = eye[0] - sy * cp * 3.1 + cy * 0.6, cyy = eye[1] - sp * 3.1 + 0.2, cz = eye[2] - cy * cp * 3.1 - sy * 0.6;
      cyy = Math.max(cyy, T.altura(cx, cz) + 0.4);
      cam.pos = [cx, cyy, cz];
    } else cam.pos = eye;
    cam.yaw = j.yaw; cam.pitch = j.pitch; cam.fov = fov;
    cam.atualizar(this.W, this.H);
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake * 10, (Math.random() - 0.5) * this.shake * 10);
    this.cena.desenhar(ctx, cam, this.mundo, { dt: dt, pessoas: pessoas, coresPipa: this.cores });
    if (!this.terceira) P.Humano.desenhar(ctx, cam, this.estJogador(eye, Dvis, E, pul), { soBracos: true });
    ctx.restore();
    this.hud(ctx);
  };

  function barra(ctx, x, y, w, h, f, cor, fundo) {
    ctx.fillStyle = fundo || 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = cor; ctx.fillRect(x, y, Math.max(0, Math.min(1, f)) * w, h);
  }

  Partida.prototype.hud = function (ctx) {
    var W = this.W, H = this.H, eu = this.eu, t = eu.telemetria(), s = Math.max(0.8, Math.min(1.4, W / 900));
    ctx.save();
    ctx.font = '600 ' + Math.round(13 * s) + 'px system-ui, sans-serif'; ctx.textBaseline = 'top';
    var x = 12, y = 12, bw = 170 * s, ph = 66 * s;
    ctx.fillStyle = 'rgba(8,16,30,0.55)'; ctx.fillRect(x - 6, y - 6, bw + 12, ph);
    ctx.fillStyle = eu.pote.cor; ctx.fillRect(x - 6, y - 6, 4, ph);
    ctx.fillStyle = '#fff'; ctx.fillText(eu.pote.nome, x + 4, y);
    var res = eu.linhaMao ? eu.linhaMao.fb : eu.pote.fb * 9.81, f = t.tensao / res;
    barra(ctx, x + 4, y + 22 * s, bw, 8 * s, f, f > 0.8 ? '#ff4b4b' : (f > 0.55 ? '#ffd23b' : '#5ddc7a'));
    var integ = eu.linhaPipa ? eu.linhaPipa.integridadeMin() : 1, integM = eu.linhaMao ? eu.linhaMao.integridadeMin() : 1, ig = Math.min(integ, integM);
    barra(ctx, x + 4, y + 36 * s, bw, 8 * s, ig, ig < 0.4 ? '#ff4b4b' : '#59b6ff');
    // placar
    var tw = 150 * s;
    ctx.fillStyle = 'rgba(8,16,30,0.55)'; ctx.fillRect(W - tw - 12, 6, tw + 6, 30 * s);
    ctx.fillStyle = '#ffd23b'; ctx.textAlign = 'right'; ctx.fillText('Cortes ' + this.placar.cortou + '   ·   Perdas ' + this.placar.perdeu, W - 12, 12);
    ctx.textAlign = 'start';
    // indicador da pipa: círculo se visível; seta na borda se estiver fora da tela
    var cc = P.Camera._t2 || (P.Camera._t2 = [0, 0, 0]);
    this.cam.cam(eu.pipa.p[0], eu.pipa.p[1], eu.pipa.p[2], cc);
    var sx = W / 2 + cc[0] / Math.max(0.1, cc[2]) * this.cam.foco, sy = H / 2 - cc[1] / Math.max(0.1, cc[2]) * this.cam.foco;
    if (cc[2] > 0.5 && sx > 20 && sx < W - 20 && sy > 20 && sy < H - 20) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx, sy, 28 * s, 0, 6.283); ctx.stroke();
    } else {
      var vx = cc[0], vy = cc[1]; if (cc[2] < 0) { vx = -vx; vy = -vy; }
      var vl = Math.sqrt(vx * vx + vy * vy) || 1; vx /= vl; vy /= vl;
      var ex = W / 2 + vx * (W / 2 - 36), ey = H / 2 - vy * (H / 2 - 36), an = Math.atan2(-vy, vx);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(an); ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.moveTo(14 * s, 0); ctx.lineTo(-8 * s, -9 * s); ctx.lineTo(-8 * s, 9 * s); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(W / 2, H / 2, 3, 0, 6.283); ctx.stroke();
    // avisos pequenos
    ctx.textAlign = 'center'; ctx.font = '800 ' + Math.round(20 * s) + 'px system-ui, sans-serif';
    for (var i = 0; i < this.msgs.length; i++) {
      var mg = this.msgs[i]; ctx.globalAlpha = Math.min(1, mg.t); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(mg.txt, W / 2 + 2, H * 0.16 + i * 28 * s + 2);
      ctx.fillStyle = mg.cor; ctx.fillText(mg.txt, W / 2, H * 0.16 + i * 28 * s);
    }
    ctx.globalAlpha = 1;
    if (eu.estado === 'caida' || eu.estado === 'cortada') {
      ctx.font = '700 ' + Math.round(16 * s) + 'px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
      ctx.fillText(eu.estado === 'cortada' ? 'Sua pipa foi cortada · toque em RELANÇAR' : 'Pipa no chão · toque em RELANÇAR', W / 2, H * 0.84); ctx.shadowBlur = 0;
    } else if (this.dica > 0) {
      ctx.globalAlpha = Math.min(1, this.dica); ctx.font = '600 ' + Math.round(13 * s) + 'px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
      var tx = 'Arraste p/ CIMA: soltar linha  ·  p/ BAIXO: puxar  ·  TOQUES: desbicar  ·  solte + desbique = giro';
      ctx.fillText(tx, W / 2, H * 0.9); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
    this.desenharBanner(ctx, W, H);
    var gv = P.Entrada.gestoVis(), En = P.Entrada;
    // região dos gestos: contorno discreto no começo da partida
    if (En.toque && this.dica > 0) {
      var z = En.zona; ctx.save(); ctx.globalAlpha = Math.min(0.5, this.dica / 4); ctx.setLineDash([8, 7]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.strokeRect(z.x0 * W, z.y0 * H, (z.x1 - z.x0) * W, (z.y1 - z.y0) * H); ctx.restore();
    }
    if (gv) {   // rastro do dedo (só feedback)
      ctx.lineCap = 'round'; ctx.strokeStyle = gv.feito ? 'rgba(255,210,59,0.7)' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(gv.x0, gv.y0); ctx.lineTo(gv.x, gv.y); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(gv.x, gv.y, 12, 0, 6.283); ctx.fill();
    }
    if (En.ult && performance.now() - En.ult.t < 900) {   // texto do último comando
      var lbl = { soltar: 'SOLTOU LINHA', puxar: 'PUXOU', desbicar: 'DESBICOU' }[En.ult.tipo], k2 = 1 - (performance.now() - En.ult.t) / 900;
      ctx.globalAlpha = k2; ctx.font = '800 ' + Math.round(17 * s) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(lbl, W * 0.68 + 1, H * 0.58 + 1); ctx.fillStyle = En.ult.tipo === 'soltar' ? '#9be15d' : (En.ult.tipo === 'puxar' ? '#ffb84d' : '#ff6b5a'); ctx.fillText(lbl, W * 0.68, H * 0.58); ctx.globalAlpha = 1; ctx.textAlign = 'start';
    }
    if (En.toque || 'ontouchstart' in window) {   // analógico fixo (sempre no mesmo lugar)
      var sv = En.stickVis(W, H);
      ctx.fillStyle = 'rgba(10,20,40,0.35)'; ctx.beginPath(); ctx.arc(sv.x0, sv.y0, sv.r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = sv.ativo ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(sv.x, sv.y, sv.r * 0.42, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  };

  /* letreiro grande "CORTOU!" (ou "LINHA CORTADA!"), com risco de corte e clarão */
  Partida.prototype.desenharBanner = function (ctx, W, H) {
    var b = this.banner; if (!b) return;
    var u = b.t / b.dur, t = b.t, ganhou = b.tipo === 'ganhou';
    var entra = Math.min(1, t / 0.28), c1 = 1.70158, back = 1 + (c1 + 1) * Math.pow(entra - 1, 3) + c1 * Math.pow(entra - 1, 2);
    var alfa = u > 0.78 ? Math.max(0, (1 - u) / 0.22) : 1;
    var tam = Math.min(W * 0.16, H * 0.2), cx = W / 2, cy = H * 0.32;
    ctx.save();
    // clarão
    if (t < 0.2) { ctx.fillStyle = (ganhou ? 'rgba(255,248,210,' : 'rgba(255,70,80,') + (0.38 * (1 - t / 0.2)) + ')'; ctx.fillRect(0, 0, W, H); }
    ctx.globalAlpha = alfa;
    // risco de corte: uma lâmina atravessando a tela na diagonal
    var sw = Math.min(1, t / 0.2), x0 = W * 0.04, y0 = cy - tam * 1.1, x1 = W * 0.96, y1 = cy + tam * 1.0;
    var gx = x0 + (x1 - x0) * sw, gy = y0 + (y1 - y0) * sw;
    var lg = ctx.createLinearGradient(x0, y0, gx, gy); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(255,255,255,0.95)');
    ctx.strokeStyle = lg; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, tam * 0.07 * (1 - u * 0.6));
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(gx, gy); ctx.stroke();
    // texto
    ctx.translate(cx, cy); ctx.rotate(-0.06); ctx.scale(back, back); ctx.transform(1, 0, -0.16, 1, 0, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.round(tam) + "px Impact, 'Arial Black', 'Segoe UI', system-ui, sans-serif";
    try { ctx.letterSpacing = Math.round(tam * 0.04) + 'px'; } catch (e) {}
    var g = ctx.createLinearGradient(0, -tam * 0.5, 0, tam * 0.5);
    if (ganhou) { g.addColorStop(0, '#fffbd0'); g.addColorStop(0.45, '#ffd23b'); g.addColorStop(1, '#ff7a18'); } else { g.addColorStop(0, '#ffe0e0'); g.addColorStop(0.45, '#ff5565'); g.addColorStop(1, '#a50019'); }
    ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(b.txt, tam * 0.05, tam * 0.07);
    ctx.strokeStyle = ganhou ? '#4a1d00' : '#2a0008'; ctx.lineWidth = tam * 0.13; ctx.strokeText(b.txt, 0, 0);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = tam * 0.015; ctx.strokeText(b.txt, 0, -tam * 0.012);
    ctx.fillStyle = g; ctx.fillText(b.txt, 0, 0);
    // subtítulo
    ctx.font = '700 ' + Math.round(tam * 0.2) + "px system-ui, 'Segoe UI', sans-serif";
    try { ctx.letterSpacing = '1px'; } catch (e) {}
    ctx.transform(1, 0, 0.16, 1, 0, 0);
    ctx.lineWidth = tam * 0.05; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(b.sub, 0, tam * 0.62);
    ctx.fillStyle = '#fff'; ctx.fillText(b.sub, 0, tam * 0.62);
    ctx.restore();
  };

  P.Partida = Partida;
})();
