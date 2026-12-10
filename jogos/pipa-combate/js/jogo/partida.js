/* PIPA · partida na arena plana: jogador em primeira pessoa, sua pipa, robô adversário opcional e HUD. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};
  var RAD = Math.PI / 180;

  function Partida(canvas, cfg) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.cfg = cfg;
    this.cena = new P.Cena({ seed: 11 });
    this.cam = new P.Camera();
    this.jog = { x: 0, z: 0, yaw: 0, pitch: 0.42, vx: 0, vz: 0, bob: 0, correndo: false };
    this.msgs = [];
    this.evIdx = 0;
    this.pausado = false;
    this.fimMsg = null;
    this.t = 0;
    this.reiniciar();
  }

  Partida.prototype.reiniciar = function () {
    var c = this.cfg;
    this.mundo = new P.Mundo({ vento: { vel: c.vento, dir: 0, rajada: c.rajada, seed: 7 }, umidade: c.umidade || 0 });
    this.mundo.vento.dx = Math.sin(0); this.mundo.vento.dz = Math.cos(0);
    this.jog.x = 0; this.jog.z = 0; this.jog.yaw = 0; this.jog.pitch = 0.45;
    var mao = this.maoMundo();
    this.eu = new P.Combatente(this.mundo, { id: 1, nome: 'Você', pote: c.pote, mao: mao, metros: c.metros, elevacao: 0.65 });
    this.robo = null;
    if (c.robo) {
      var rb = new P.Combatente(this.mundo, { id: 2, nome: 'Robô', pote: c.robo.pote, mao: [26, 1.5, 0], metros: c.metros, elevacao: 0.65 });
      this.robo = { c: rb, tAcao: 2 + Math.random() * 2, dirLat: 1, humor: 0 };
    }
    this.evIdx = 0; this.msgs = []; this.fimMsg = null;
    this.placar = { cortou: 0, perdeu: 0 };
    this.olharPara(this.eu.pipa.p);
  };

  /* mão em primeira pessoa: à frente e à direita da câmera */
  Partida.prototype.maoMundo = function () {
    var j = this.jog, cp = Math.cos(j.pitch), sp = Math.sin(j.pitch), cy = Math.cos(j.yaw), sy = Math.sin(j.yaw);
    var f = [sy * cp, sp, cy * cp], r = [cy, 0, -sy], u = [-sy * sp, cp, -cy * sp];
    return [j.x + f[0] * 0.5 + r[0] * 0.26 - u[0] * 0.36, 1.65 + f[1] * 0.5 - u[1] * 0.36, j.z + f[2] * 0.5 + r[2] * 0.26 - u[2] * 0.36];
  };

  Partida.prototype.olharPara = function (q) {
    var j = this.jog, dx = q[0] - j.x, dy = q[1] - 1.65, dz = q[2] - j.z;
    j.yaw = Math.atan2(dx, dz); j.pitch = Math.max(-0.3, Math.min(1.0, Math.atan2(dy, Math.sqrt(dx * dx + dz * dz))));
  };

  Partida.prototype.relancar = function () {
    var antigo = this.eu, m = this.mundo, i;
    m.linhas = m.linhas.filter(function (l) { return l.grupo !== 1; });
    m.combatentes = m.combatentes.filter(function (c) { return c !== antigo; });
    var mao = this.maoMundo();
    this.eu = new P.Combatente(m, { id: 1, nome: 'Você', pote: this.cfg.pote, mao: mao, metros: Math.min(this.cfg.metros, 60), elevacao: 0.6 });
    // a nova pipa parte à frente do jogador, no vento
    this.olharPara(this.eu.pipa.p);
    this.aviso('Pipa relançada!', '#9be15d');
  };

  Partida.prototype.aviso = function (txt, cor) { this.msgs.push({ t: 3.2, txt: txt, cor: cor || '#fff' }); if (this.msgs.length > 4) this.msgs.shift(); };

  Partida.prototype.passo = function (dt) {
    var E = P.Entrada, e = E.ler(), j = this.jog, m = this.mundo;
    if (e.pausa) { this.pausado = !this.pausado; if (this.aoPausa) this.aoPausa(this.pausado); }
    if (this.pausado) { E.consumir(); return; }
    // olhar
    j.yaw += e.dYaw; j.pitch = Math.max(-1.2, Math.min(1.35, j.pitch + e.dPitch));
    // andar
    var vel = e.correr ? 5.6 : 2.4, cy = Math.cos(j.yaw), sy = Math.sin(j.yaw);
    var alvoX = (sy * e.mz + cy * e.mx) * vel, alvoZ = (cy * e.mz - sy * e.mx) * vel;
    var a = Math.min(1, dt * 7);
    j.vx += (alvoX - j.vx) * a; j.vz += (alvoZ - j.vz) * a;
    j.x = Math.max(-190, Math.min(190, j.x + j.vx * dt)); j.z = Math.max(-190, Math.min(190, j.z + j.vz * dt));
    var sp = Math.sqrt(j.vx * j.vx + j.vz * j.vz); j.bob += sp * dt * 1.9;
    // mão e controles do carretel
    var eu = this.eu;
    eu.maoBase = this.maoMundo();
    eu.entrada.carretel = e.soltar ? 1 : (e.recolher ? -1 : 0);
    if (e.puxao) eu.entrada.puxao = true;
    if (e.relancar) this.relancar();
    if (this.robo) this.pensarRobo(dt);
    m.avancar(dt);
    this.t += dt;
    this.processarEventos();
    E.consumir();
    for (var i = this.msgs.length - 1; i >= 0; i--) { this.msgs[i].t -= dt; if (this.msgs[i].t <= 0) this.msgs.splice(i, 1); }
  };

  /* robô: anda de um lado para o outro tentando cruzar a linha da sua pipa e dá puxões */
  Partida.prototype.pensarRobo = function (dt) {
    var r = this.robo, c = r.c, eu = this.eu;
    if (c.estado === 'cortada' || c.estado === 'caida') { c.entrada.carretel = -1; return; }
    r.tAcao -= dt;
    var alvoX = eu.pipa.p[0] + (r.dirLat > 0 ? 7 : -7);                    // passa por cima da pipa do jogador
    var kx = c.pipa.p[0];
    var dx = alvoX - kx, passo = Math.max(-3.8, Math.min(3.8, dx * 0.5));
    c.maoBase[0] += passo * dt; c.maoBase[0] = Math.max(-70, Math.min(70, c.maoBase[0]));
    c.maoBase[1] = 1.5; c.maoBase[2] = 0;
    // altura: tenta ficar 8 m acima da pipa do jogador
    var dh = (eu.pipa.p[1] + 6) - c.pipa.p[1];
    c.entrada.carretel = dh > 6 ? -1 : (dh < -6 ? 1 : 0);
    if (r.tAcao <= 0) { c.entrada.puxao = true; r.tAcao = 2.5 + Math.random() * 3; if (Math.random() < 0.35) r.dirLat = -r.dirLat; }
    c.puxaForca = 2.5;
  };

  Partida.prototype.processarEventos = function () {
    var ev = this.mundo.eventos;
    while (this.evIdx < ev.length) {
      var e = ev[this.evIdx++];
      if (e.grupo === 1) {
        this.placar.perdeu++;
        this.aviso(e.causa === 'corte' ? 'SUA LINHA FOI CORTADA!' : 'SUA LINHA ARREBENTOU!', '#ff5d6c');
      } else if (e.grupo === 2) {
        if (e.agressor === 1) { this.placar.cortou++; this.aviso('VOCÊ CORTOU A PIPA DO ROBÔ!', '#ffd23b'); }
        else this.aviso('A linha do robô arrebentou', '#cfd8ff');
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

  Partida.prototype.desenhar = function (dt) {
    this.redimensionar();
    var ctx = this.ctx, j = this.jog, cam = this.cam;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    cam.pos = [j.x, 1.65 + Math.sin(j.bob) * 0.035 * Math.min(1, Math.hypot(j.vx, j.vz) / 3), j.z];
    cam.yaw = j.yaw; cam.pitch = j.pitch; cam.fov = (this.eu.puxaT > 0 ? 72 : 70) * RAD;
    cam.atualizar(this.W, this.H);
    this.cena.desenhar(ctx, cam, this.mundo, { dt: dt });
    this.mao(ctx, cam);
    this.hud(ctx);
  };

  /* mão e pote em primeira pessoa (desenhados por cima) */
  Partida.prototype.mao = function (ctx, cam) {
    var W = this.W, H = this.H, eu = this.eu, pote = eu.pote;
    var p = eu.puxaT > 0 ? Math.sin(Math.PI * (1 - eu.puxaT / eu.puxaDur)) : 0;
    var bx = W * 0.74 + p * 26, by = H * 1.02 - Math.sin(this.jog.bob) * 3 + p * 38, s = Math.min(W, H * 1.6) / 900;
    ctx.save(); ctx.translate(bx, by); ctx.scale(s, s);
    var g = ctx.createLinearGradient(-60, -90, 60, 30); g.addColorStop(0, '#8a5a3a'); g.addColorStop(1, '#4b2e1d');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -10, 70, 90, 0.15, 0, 6.283); ctx.fill();               // pote (madeira)
    ctx.fillStyle = pote.cor; ctx.beginPath(); ctx.ellipse(0, -48, 62, 28, 0.1, 0, 6.283); ctx.fill();           // linha enrolada
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
    for (var i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(0, -48, 62 - i * 11, 28 - i * 5, 0.1, 0, 6.283); ctx.stroke(); }
    ctx.fillStyle = '#e7b890'; ctx.beginPath(); ctx.ellipse(-74, -8, 28, 46, 0.6, 0, 6.283); ctx.fill();         // mãos
    ctx.beginPath(); ctx.ellipse(70, -4, 26, 44, -0.6, 0, 6.283); ctx.fill();
    ctx.restore();
  };

  function barra(ctx, x, y, w, h, f, cor, fundo) {
    ctx.fillStyle = fundo || 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = cor; ctx.fillRect(x, y, Math.max(0, Math.min(1, f)) * w, h);
  }

  Partida.prototype.hud = function (ctx) {
    var W = this.W, H = this.H, eu = this.eu, t = eu.telemetria(), s = Math.max(0.8, Math.min(1.4, W / 900));
    ctx.save();
    ctx.font = '600 ' + Math.round(13 * s) + 'px system-ui, sans-serif'; ctx.textBaseline = 'top';
    // painel esquerdo
    var x = 12, y = 12, bw = 190 * s;
    ctx.fillStyle = 'rgba(8,16,30,0.55)'; ctx.fillRect(x - 6, y - 6, bw + 12, 118 * s);
    ctx.fillStyle = eu.pote.cor; ctx.fillRect(x - 6, y - 6, 4, 118 * s);
    ctx.fillStyle = '#fff'; ctx.fillText(eu.pote.nome, x + 4, y);
    var res = eu.linhaMao ? eu.linhaMao.fb : eu.pote.fb * 9.81;
    var Tkgf = t.tensao / 9.81, lim = eu.pote.fb;
    ctx.fillStyle = '#cfd8ff'; ctx.fillText('Tensão ' + Tkgf.toFixed(1) + ' / ' + lim.toFixed(0) + ' kgf', x + 4, y + 20 * s);
    var f = t.tensao / res; barra(ctx, x + 4, y + 38 * s, bw, 9 * s, f, f > 0.8 ? '#ff4b4b' : (f > 0.55 ? '#ffd23b' : '#5ddc7a'));
    var integ = eu.linhaPipa ? eu.linhaPipa.integridadeMin() : 1, integM = eu.linhaMao ? eu.linhaMao.integridadeMin() : 1, ig = Math.min(integ, integM);
    ctx.fillStyle = '#cfd8ff'; ctx.fillText('Integridade da linha ' + Math.round(ig * 100) + '%', x + 4, y + 54 * s);
    barra(ctx, x + 4, y + 72 * s, bw, 9 * s, ig, ig < 0.4 ? '#ff4b4b' : '#59b6ff');
    ctx.fillStyle = '#cfd8ff'; ctx.fillText('Linha solta ' + t.linha.toFixed(0) + ' m · pote ' + Math.max(0, t.restante).toFixed(0) + ' m', x + 4, y + 88 * s);
    // vento + pipa
    ctx.fillStyle = 'rgba(8,16,30,0.55)'; ctx.fillRect(W - 206 * s, 6, 200 * s, 84 * s);
    ctx.fillStyle = '#fff'; ctx.fillText('Pipa ' + t.altura.toFixed(0) + ' m alt · ' + t.dist.toFixed(0) + ' m', W - 198 * s, 12);
    ctx.fillStyle = '#cfd8ff'; ctx.fillText('Vento ' + (this.cfg.vento * 3.6).toFixed(0) + ' km/h · ' + t.vel.toFixed(0) + ' m/s', W - 198 * s, 12 + 20 * s);
    ctx.fillText('Cortes ' + this.placar.cortou + '  ·  Perdas ' + this.placar.perdeu, W - 198 * s, 12 + 40 * s);
    // bússola do vento (seta para onde o vento vai)
    var cx = W - 30 * s, cyy = 70 * s, v = this.mundo.vento, ang = Math.atan2(v.dx, v.dz) - this.jog.yaw;
    ctx.strokeStyle = '#9be15d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, cyy); ctx.lineTo(cx + Math.sin(ang) * 14 * s, cyy - Math.cos(ang) * 14 * s); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cyy, 16 * s, 0, 6.283); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.stroke();
    // indicador da pipa: círculo se visível; seta na borda apontando para ela se estiver fora da tela
    var cc = P.Camera._t2 || (P.Camera._t2 = [0, 0, 0]);
    this.cam.cam(eu.pipa.p[0], eu.pipa.p[1], eu.pipa.p[2], cc);
    var sx = W / 2 + cc[0] / Math.max(0.1, cc[2]) * this.cam.foco, sy = H / 2 - cc[1] / Math.max(0.1, cc[2]) * this.cam.foco;
    if (cc[2] > 0.5 && sx > 20 && sx < W - 20 && sy > 20 && sy < H - 20) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx, sy, 26 * s, 0, 6.283); ctx.stroke();
    } else {
      var vx = cc[0], vy = cc[1]; if (cc[2] < 0) { vx = -vx; vy = -vy; }
      var vl = Math.sqrt(vx * vx + vy * vy) || 1; vx /= vl; vy /= vl;
      var ex = W / 2 + vx * (W / 2 - 36), ey = H / 2 - vy * (H / 2 - 36), ang = Math.atan2(-vy, vx);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang); ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.moveTo(14 * s, 0); ctx.lineTo(-8 * s, -9 * s); ctx.lineTo(-8 * s, 9 * s); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('pipa', ex - vx * 26, ey + vy * 26 - 6); ctx.textAlign = 'start';
    }
    // mira
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(W / 2, H / 2, 3, 0, 6.283); ctx.stroke();
    // mensagens
    ctx.textAlign = 'center'; ctx.font = '800 ' + Math.round(26 * s) + 'px system-ui, sans-serif';
    for (var i = 0; i < this.msgs.length; i++) {
      var mg = this.msgs[i]; ctx.globalAlpha = Math.min(1, mg.t); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(mg.txt, W / 2 + 2, H * 0.22 + i * 34 * s + 2);
      ctx.fillStyle = mg.cor; ctx.fillText(mg.txt, W / 2, H * 0.22 + i * 34 * s);
    }
    ctx.globalAlpha = 1;
    if (eu.estado === 'caida' || eu.estado === 'cortada') {
      ctx.font = '700 ' + Math.round(16 * s) + 'px system-ui, sans-serif'; ctx.fillStyle = '#fff';
      ctx.fillText(eu.estado === 'cortada' ? 'Pipa cortada: recolha a linha (Z) e aperte R para relançar' : 'Pipa no chão: aperte R para relançar', W / 2, H * 0.82);
    }
    // direcional virtual
    var sv = P.Entrada.stickVis();
    if (sv) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sv.x0, sv.y0, 55, 0, 6.283); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(sv.x, sv.y, 22, 0, 6.283); ctx.fill(); }
    ctx.restore();
  };

  P.Partida = Partida;
})();
