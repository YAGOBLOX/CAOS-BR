/* PIPA · partida no parque: jogador em primeira pessoa (C troca para terceira pessoa), robô adversário,
   avisos de corte com som e HUD enxuto. O vento é fixo. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};
  var RAD = Math.PI / 180, T = P.Terreno;
  var VENTO = { vel: 5, rajada: 0.25 };                     // ~22 km/h, constante em todas as partidas

  function Partida(canvas, cfg) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.cfg = cfg || {};
    this.modo = 'explorar';                              // explorar (câmera livre, sem pipa) | lancando (animação) | empinando
    this.cena = new P.Cena({ seed: 11 });
    this.cam = new P.Camera();
    this.jog = { x: 0, z: 0, yaw: 0, pitch: 0.05, vx: 0, vz: 0, bob: 0, fase: 0, offYaw: 0, trYaw: 0 };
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
    return [j.x, gy + 1.65 + Math.sin(j.bob * 2) * 0.03 * amp , j.z];
  };

  Partida.prototype.puxaVis = function () {
    var c = this.eu; return c && c.puxaT > 0 && c.puxaTipo !== 'puxar' ? Math.sin(Math.PI * (1 - c.puxaT / c.puxaDur)) : 0;
  };

  /* animação das mãos nos gestos (só visual): puxar = mão sobe, agarra a linha e puxa para o corpo, duas vezes, com a mão do pote
     acompanhando; soltar = mão desliza para frente deixando a linha correr; desbicar = tranco curto (ver puxaVis) */
  function suave(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  Partida.prototype.animMaos = function (dt, D, E) {
    var a = this.anim, j = this.jog; if (!a) return;
    a.t += dt; if (a.t >= a.dur) { this.anim = null; return; }
    var k = a.t / a.dur, sy = Math.sin(j.yaw), cy = Math.cos(j.yaw), sp = Math.sin(j.pitch), cp = Math.cos(j.pitch);
    var f = [sy * cp, sp, cy * cp], u = [-sy * sp, cp, -cy * sp], r = [cy, 0, -sy], s = 0, s2 = 0;
    if (a.tipo === 'puxar') {            // dois ciclos "alcança → puxa → volta"
      var q = (k * 2) % 1, ciclo = q < 0.25 ? suave(q / 0.25) : (q < 0.8 ? 1 - 1.8 * suave((q - 0.25) / 0.55) : -0.8 + 0.8 * suave((q - 0.8) / 0.2));
      s = ciclo; s2 = -ciclo * 0.5;
      for (var i = 0; i < 3; i++) { D[i] += f[i] * 0.11 * s + u[i] * 0.09 * s - r[i] * 0.03 * s; E[i] += f[i] * 0.06 * s2 + u[i] * 0.05 * s2; }
    } else {                              // soltar: a mão vai para frente e sobe, depois volta
      s = k < 0.35 ? suave(k / 0.35) : (k < 0.55 ? 1 : 1 - suave((k - 0.55) / 0.45));
      for (var m = 0; m < 3; m++) { D[m] += f[m] * 0.14 * s + u[m] * 0.10 * s + r[m] * 0.02 * s; E[m] -= f[m] * 0.02 * s; }
    }
  };

  /* sem pipa: as mãos ficam soltas ao lado do corpo, balançando na caminhada */
  Partida.prototype.maosLivres = function (D, E) {
    var j = this.jog, cy = Math.cos(j.yaw), sy = Math.sin(j.yaw), eye = this.olho(), sw = Math.sin(j.fase) * Math.min(1, Math.hypot(j.vx, j.vz) / 2.5) * 0.18;
    var f = [sy, 0, cy], r = [cy, 0, -sy];
    D[0] = eye[0] + f[0] * (0.30 + sw) + r[0] * 0.24; D[1] = eye[1] - 0.62; D[2] = eye[2] + f[2] * (0.30 + sw) + r[2] * 0.24;
    E[0] = eye[0] + f[0] * (0.30 - sw) - r[0] * 0.24; E[1] = eye[1] - 0.62; E[2] = eye[2] + f[2] * (0.30 - sw) - r[2] * 0.24;
  };

  Partida.prototype.maoMundo = function () {
    var j = this.jog, D = [0, 0, 0], E = [0, 0, 0];
    maos(this.olho(), j.yaw, j.pitch, D, E); return D;
  };

  Partida.prototype.novoRobo = function () {
    // o robô nunca usa linha melhor que a sua: só potes com corte e força menores ou iguais (e que não arrebentem sozinhos)
    var meu = P.Linhas.notas(this.cfg.pote);
    var lista = P.Linhas.lista.filter(function (p) {
      if (p.proibida || p.fb < 6) return false; var n = P.Linhas.notas(p);
      return n.corte <= meu.corte && n.forca <= meu.forca + 0.5;
    });
    if (!lista.length) lista = P.Linhas.lista.filter(function (p) { return !p.proibida && p.fb >= 6; }).sort(function (a, b) { return P.Linhas.notas(a).corte - P.Linhas.notas(b).corte; }).slice(0, 4);
    var pote = lista[Math.floor(Math.random() * lista.length)];
    var x = 26, z = 0, D = [0, 0, 0], E = [0, 0, 0], eye = [x, T.altura(x, z) + 1.65, z];
    maos(eye, 0, 0.5, D, E);
    var rb = new P.Combatente(this.mundo, { id: 2, nome: 'Robô', pote: pote, mao: D, metros: this.cfg.metros, elevacao: 0.65, pipa: this.pipaRobo });
    this.robo = { c: rb, x: x, z: z, yaw: 0, pitch: 0.5, fase: 0, vx: 0, vz: 0, tAcao: 2 + Math.random() * 2, dirLat: 1, tMorto: 0, cor: 1 + Math.floor(Math.random() * 3), pote: pote };
  };

  /* recomeça no modo explorar: sem pipa, câmera livre */
  Partida.prototype.reiniciar = function () {
    this.mundo = new P.Mundo({ vento: { vel: VENTO.vel, dir: 0, rajada: VENTO.rajada, seed: 7 }, umidade: 0 });
    this.mundo.vento.dx = 0; this.mundo.vento.dz = 1;
    this.cores = {}; this.pipaRobo = null; this.eu = null; this.robo = null;
    this.cena.rabiolas = {};
    this.modo = 'explorar'; this.tEmp = 0; this.lt = 0; this.anim = null; this.caiu = false;
    this.jog.x = 0; this.jog.z = 0; this.jog.yaw = 0; this.jog.pitch = 0.05; this.jog.vx = 0; this.jog.vz = 0;
    this.evIdx = 0; this.msgs = []; this.banner = null; this.dica = 14;
    this.placar = { cortou: 0, perdeu: 0 };
    document.body.classList.remove('caida');
    this.marcarModo();
  };

  Partida.prototype.marcarModo = function () {
    var cl = document.body.classList;
    cl.toggle('explorando', this.modo === 'explorar'); cl.toggle('lancando', this.modo === 'lancando'); cl.toggle('empinando', this.modo === 'empinando');
  };

  /* depois de escolher pipa e linha: o personagem ergue a pipa, joga ao vento e solta linha (animação), então os gestos assumem */
  Partida.prototype.iniciarEmpinar = function (cfg) {
    this.cfg = cfg; var v = P.Pipas.variantes, L = P.Pipas.lista;
    this.cores = {}; this.cores[1] = cfg.cores || v[(cfg.corPipa || 0) % v.length].cores;
    this.pipaRobo = L[Math.floor(Math.random() * L.length)];
    var j = this.jog; j.yaw = 0; j.pitch = 0.32; j.vx = j.vz = 0;                  // de frente para o vento (+z)
    this.eu = new P.Combatente(this.mundo, { id: 1, nome: 'Você', pote: cfg.pote, mao: this.maoMundo(), metros: 1.2, elevacao: 0.35, pipa: cfg.pipa });
    this.eu.linhaMao.imune = true;
    this.lmao = this.maoMundo();
    this.robo = null;
    if (cfg.robo) { this.novoRobo(); var o = v[Math.floor(Math.random() * v.length)].cores; this.cores[2] = o === this.cores[1] ? v[(v.indexOf(o) + 2) % v.length].cores : o; }
    this.modo = 'lancando'; this.lt = 0; this.tEmp = 0; this.anim = null; this.dica = 0; this.caiu = false;
    this.marcarModo();
  };

  /* guarda a pipa e a linha: volta a explorar o mapa com câmera livre */
  Partida.prototype.guardarPipa = function () {
    var m = this.mundo;
    m.linhas = m.linhas.filter(function (l) { return l.grupo !== 1 && l.grupo !== 2; });
    m.combatentes = [];
    this.cena.rabiolas[1] = null; this.cena.rabiolas[2] = null;
    this.eu = null; this.robo = null; this.anim = null; this.caiu = false; this.lento = 0;
    document.body.classList.remove('caida');
    this.modo = 'explorar'; this.dica = 8; this.marcarModo();
    this.aviso('Pipa guardada · explore o parque', '#cfe8ff');
  };

  Partida.prototype.olharPara = function (q) {
    var j = this.jog, dx = q[0] - j.x, dy = q[1] - 1.65, dz = q[2] - j.z;
    j.yaw = Math.atan2(dx, dz); j.pitch = Math.max(-0.3, Math.min(1.1, Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) * 0.62 - 0.02));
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
    if (this.lento > 0) { this.lento -= dt; dt *= 0.3 + 0.7 * Math.max(0, 1 - this.lento / 1.2); }   // câmera lenta depois de um corte
    if (e.camera) this.terceira = !this.terceira;
    var eu = this.eu, lan = this.modo === 'lancando', emp = this.modo === 'empinando', cy = Math.cos(j.yaw), sy = Math.sin(j.yaw);
    if (e.alternar) { if (this.modo === 'explorar' && this.aoEmpinar) this.aoEmpinar(); else if (emp) this.guardarPipa(); }
    if (e.empinar && this.modo === 'explorar' && this.aoEmpinar) this.aoEmpinar();
    if (e.guardar && emp) this.guardarPipa();
    eu = this.eu; emp = this.modo === 'empinando';
    if (!eu) {
      // câmera livre: arraste para olhar (cima/baixo/lados)
      j.yaw += e.lookX * 0.0058; j.pitch = Math.max(-1.35, Math.min(1.35, j.pitch - e.lookY * 0.0058));
      if (e.olhaX || e.olhaY) { j.yaw += e.olhaX * dt * 1.8; j.pitch = Math.max(-1.35, Math.min(1.35, j.pitch - e.olhaY * dt * 1.4)); }
    } else {
      // câmera estável: não se mexe com soltar/puxar/desbicar; só gira devagar quando a pipa sai da área central
      var K = eu.pipa.p, kdx = K[0] - j.x, kdz = K[2] - j.z, kd = Math.sqrt(kdx * kdx + kdz * kdz);
      var trY = Math.atan2(kdx, kdz), trP = Math.max(-0.1, Math.min(1.15, Math.atan2(K[1] - 1.65, Math.max(3, kd)) * 0.62 - 0.02));
      if (eu.estado !== 'voando') trP = Math.min(trP, 0.2);
      if (lan) { trY = 0; trP = Math.min(trP, 0.5); }
      var eY = ang(trY - j.yaw), DZY = 0.38, eP = trP - j.pitch, DZP = 0.14;
      if (lan) { DZY = 0.05; DZP = 0.05; }
      if (Math.abs(eY) > DZY) j.yaw += (eY - Math.sign(eY) * DZY * 0.6) * Math.min(1, dt * 1.1);
      if (Math.abs(eP) > DZP) j.pitch += (eP - Math.sign(eP) * DZP * 0.6) * Math.min(1, dt * 1.1);
    }
    cy = Math.cos(j.yaw); sy = Math.sin(j.yaw);
    // andar (parado durante o lançamento)
    var vel = e.correr ? 5.6 : 2.4, mxx = lan ? 0 : e.mx, mzz = lan ? 0 : e.mz;
    var alvoX = (sy * mzz + cy * mxx) * vel, alvoZ = (cy * mzz - sy * mxx) * vel;
    var a = Math.min(1, dt * 7);
    j.vx += (alvoX - j.vx) * a; j.vz += (alvoZ - j.vz) * a;
    j.x = Math.max(-170, Math.min(170, j.x + j.vx * dt)); j.z = Math.max(-170, Math.min(170, j.z + j.vz * dt));
    var sp = Math.sqrt(j.vx * j.vx + j.vz * j.vz); j.bob += sp * dt * 1.9; j.fase += sp * dt * 3.1;
    if (eu) {
      eu.maoBase = lan ? this.lmao.slice() : this.maoMundo();
      if (lan) this.passoLancamento(dt);
      // cada gesto = um comando individual
      if (emp) {
        if (e.soltar) { eu.soltarGesto(e.dirGesto); this.anim = { tipo: 'soltar', t: 0, dur: 0.9 }; }
        if (e.puxar) { eu.puxarGesto(e.dirGesto); this.anim = { tipo: 'puxar', t: 0, dur: 1.0 }; }
        if (e.desbicar) { eu.desbicarGesto(e.dirGesto); P.Som.puxao(); }
      }
    }
    this.caiu = !!eu && emp && (eu.estado === 'caida' || eu.estado === 'cortada');
    document.body.classList.toggle('caida', this.caiu);
    if (e.relancar && eu && emp) this.relancar();
    if (this.robo) this.pensarRobo(dt);
    m.avancar(dt);
    this.t += dt; if (this.eu) this.tEmp += dt;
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

  /* lançamento: 0–1,3 s segura a pipa na frente do corpo; 1,3 s joga ao vento e a pipa sobe (movimento guiado) enquanto a linha corre */
  Partida.prototype.passoLancamento = function (dt) {
    var eu = this.eu, pp = eu.pipa, m0 = this.lmao, t = this.lt += dt, T0 = 1.3, DUR = 3.6;
    var j = this.jog, cp = Math.cos(j.pitch), sp = Math.sin(j.pitch), cy = Math.cos(j.yaw), sy = Math.sin(j.yaw);
    if (t < T0) {
      var f = [sy * cp, sp, cy * cp], u = [-sy * sp, cp, -cy * sp], D = this.maoMundo();
      var seg = [D[0] + f[0] * 0.30 + u[0] * 0.14, D[1] + f[1] * 0.30 + u[1] * 0.14, D[2] + f[2] * 0.30 + u[2] * 0.14];
      pp.p[0] = seg[0]; pp.p[1] = seg[1]; pp.p[2] = seg[2]; pp.v[0] = pp.v[1] = pp.v[2] = 0; pp.w[0] = pp.w[1] = pp.w[2] = 0;
      if (t > T0 - 0.35 && !this.anim) this.anim = { tipo: 'soltar', t: 0, dur: 0.9 };
    } else if (t < T0 + DUR) {
      var uu = (t - T0) / DUR, e2 = uu * uu * (3 - 2 * uu), d = 0.9 + e2 * 30, el = 0.62;
      var tx = m0[0] + 0 * d, ty = m0[1] + Math.sin(el) * d, tz = m0[2] + Math.cos(el) * d;
      pp.v[0] = (tx - pp.p[0]) / dt; pp.v[1] = (ty - pp.p[1]) / dt; pp.v[2] = (tz - pp.p[2]) / dt;
      pp.p[0] = tx; pp.p[1] = ty; pp.p[2] = tz; pp.w[0] = pp.w[1] = pp.w[2] = 0;
      var need = d * 1.1 - eu.linhaMao.comp; if (need > 0.01) eu.pend = Math.max(eu.pend, need);
    } else {
      eu.linhaMao.imune = false; if (eu.linhaPipa) eu.linhaPipa.imune = false;
      this.modo = 'empinando'; this.dica = 12; this.marcarModo(); this.aviso('Pipa no ar!', '#9be15d');
    }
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
      // nos primeiros 40 s o robô só empina (dá tempo de você subir a pipa)
      var vmax = Math.max(0, Math.min(1.6, (this.tEmp - 25) * 0.25)), passo = Math.max(-vmax, Math.min(vmax, dx * 0.3));
      if (fr > 0.5) passo = 0; else if (fr > 0.35) passo *= 0.4;
      var nx = Math.max(-70, Math.min(70, r.x + passo * dt));
      r.vx = (nx - r.x) / dt; r.vz = 0; r.x = nx;
      var dh = (eu.pipa.p[1] + 6) - c.pipa.p[1];
      c.entrada.carretel = fr > 0.45 ? 1 : (dh > 6 ? 1 : (dh < -6 ? -1 : 0));   // robô mais baixo que a sua pipa: dá linha; mais alto: recolhe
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
        this.placar.perdeu++; this.shake = 0.7; this.lento = 1.2;
        this.banner = { t: 0, dur: 2.8, tipo: 'perdeu', txt: e.causa === 'corte' ? 'LINHA CORTADA!' : 'ARREBENTOU!', sub: 'Aperte R para soltar outra pipa' };
        P.Som.perdeu();
      } else if (e.grupo === 2) {
        if (e.agressor === 1) {
          this.placar.cortou++; this.shake = 0.8; this.lento = 1.2;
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
    return { x: j.x, z: j.z, yaw: j.yaw, pitch: j.pitch, fase: j.fase, vx: j.vx, vz: j.vz, olho: eye, maoD: Dvis, maoE: E, puxa: pul, cor: P.Humano.CORES[0], corLinha: this.eu ? this.eu.pote.cor : '#fff', pote: this.eu ? this.eu.pote : null, semPote: !this.eu, carr: this.eu ? this.eu.vCarr : 0 };
  };

  Partida.prototype.desenhar = function (dt) {
    this.redimensionar();
    var ctx = this.ctx, j = this.jog, cam = this.cam, eu = this.eu, i;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    var eye = this.olho(), pul = this.puxaVis(), D = [0, 0, 0], E = [0, 0, 0];
    maos(eye, j.yaw, j.pitch, D, E);
    if (!eu) this.maosLivres(D, E);
    this.animMaos(dt, D, E);
    // a mão desenhada vai um pouco para trás no puxão (a física é a da mão de verdade)
    var pd = eu ? eu.puxaDir : [0, 0, 1], Dvis = [D[0] + pd[0] * 0.34 * pul, D[1] + pd[1] * 0.34 * pul, D[2] + pd[2] * 0.34 * pul];
    if (eu && eu.linhaMao) eu.linhaMao.maoVis = Dvis;
    if (eu && eu.linhaPipa && eu.linhaPipa !== eu.linhaMao) eu.linhaPipa.maoVis = null;
    var pessoas = [];
    if (this.robo) {
      var r = this.robo, rr = r.c;
      if (r.D) {
        var rp = rr.puxaT > 0 ? Math.sin(Math.PI * (1 - rr.puxaT / rr.puxaDur)) : 0, rd = rr.puxaDir;
        var rD = [r.D[0] + rd[0] * 0.34 * rp, r.D[1] + rd[1] * 0.34 * rp, r.D[2] + rd[2] * 0.34 * rp];
        if (rr.linhaMao) rr.linhaMao.maoVis = rD;
        if (rr.linhaPipa && rr.linhaPipa !== rr.linhaMao) rr.linhaPipa.maoVis = null;
        pessoas.push({ est: { x: r.x, z: r.z, yaw: r.yaw, pitch: r.pitch, fase: r.fase, vx: r.vx, vz: r.vz, olho: r.eye, maoD: rD, maoE: r.E, puxa: rp, cor: P.Humano.CORES[r.cor], corLinha: r.pote.cor, pote: r.pote, carr: rr.vCarr }, opt: {} });
      }
    }
    if (this.terceira) pessoas.push({ est: this.estJogador(eye, Dvis, E, pul), opt: {} });
    // câmera
    var fov = 80 * RAD;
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
    var escP = 12;
    if (eu) { var kd2 = Math.sqrt(Math.pow(eu.pipa.p[0] - eye[0], 2) + Math.pow(eu.pipa.p[1] - eye[1], 2) + Math.pow(eu.pipa.p[2] - eye[2], 2)); escP = 1.3 + 10.7 * suave((kd2 - 1.5) / 22); }
    this.cena.desenhar(ctx, cam, this.mundo, { dt: dt, pessoas: pessoas, coresPipa: this.cores, escalaPipa: escP });
    if (!this.terceira) P.Humano.desenhar(ctx, cam, this.estJogador(eye, Dvis, E, pul), { soBracos: true });
    ctx.restore();
    this.hud(ctx);
  };

  function barra(ctx, x, y, w, h, f, cor, fundo) {
    ctx.fillStyle = fundo || 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = cor; ctx.fillRect(x, y, Math.max(0, Math.min(1, f)) * w, h);
  }

  Partida.prototype.hud = function (ctx) {
    var W = this.W, H = this.H, eu = this.eu, s = Math.max(0.8, Math.min(1.4, W / 900));
    ctx.save();
    ctx.font = '600 ' + Math.round(13 * s) + 'px system-ui, sans-serif'; ctx.textBaseline = 'top';
    // placar
    var tw = 150 * s;
    if (this.modo !== 'explorar') {
    ctx.fillStyle = 'rgba(8,16,30,0.55)'; ctx.fillRect(W - tw - 12, 6, tw + 6, 30 * s);
    ctx.fillStyle = '#ffd23b'; ctx.textAlign = 'right'; ctx.fillText('Cortes ' + this.placar.cortou + '   ·   Perdas ' + this.placar.perdeu, W - 12, 12);
    }
    ctx.textAlign = 'start';
    // marcadores: círculo sobre a pipa se visível; seta na borda da tela (com distância) se estiver fora
    var self = this, cc = P.Camera._t2 || (P.Camera._t2 = [0, 0, 0]);
    function marcador(K, cor, rotulo) {
      self.cam.cam(K[0], K[1], K[2], cc);
      var sx = W / 2 + cc[0] / Math.max(0.1, cc[2]) * self.cam.foco, sy = H / 2 - cc[1] / Math.max(0.1, cc[2]) * self.cam.foco;
      if (cc[2] > 0.5 && sx > 20 && sx < W - 20 && sy > 20 && sy < H - 20) {
        ctx.strokeStyle = cor; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(sx, sy, 24 * s, 0, 6.283); ctx.stroke();
        if (rotulo) { ctx.fillStyle = cor; ctx.textAlign = 'center'; ctx.font = '700 ' + Math.round(11 * s) + 'px system-ui,sans-serif'; ctx.fillText(rotulo, sx, sy + 28 * s); }
      } else {
        var vx = cc[0], vy = cc[1]; if (cc[2] < 0) { vx = -vx; vy = -vy; }
        var vl = Math.sqrt(vx * vx + vy * vy) || 1; vx /= vl; vy /= vl;
        var ex = W / 2 + vx * (W / 2 - 40), ey = H / 2 - vy * (H / 2 - 40), an = Math.atan2(-vy, vx);
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(an); ctx.fillStyle = cor;
        ctx.beginPath(); ctx.moveTo(14 * s, 0); ctx.lineTo(-8 * s, -9 * s); ctx.lineTo(-8 * s, 9 * s); ctx.closePath(); ctx.fill(); ctx.restore();
        if (rotulo) { ctx.fillStyle = cor; ctx.textAlign = 'center'; ctx.font = '700 ' + Math.round(11 * s) + 'px system-ui,sans-serif'; ctx.fillText(rotulo, Math.max(40, Math.min(W - 40, ex - vx * 28 * s)), Math.max(16, Math.min(H - 16, ey + vy * 28 * s))); }
      }
      ctx.textAlign = 'start';
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(W / 2, H / 2, 3, 0, 6.283); ctx.stroke();
    // avisos pequenos
    ctx.textAlign = 'center'; ctx.font = '800 ' + Math.round(20 * s) + 'px system-ui, sans-serif';
    for (var i = 0; i < this.msgs.length; i++) {
      var mg = this.msgs[i]; ctx.globalAlpha = Math.min(1, mg.t); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(mg.txt, W / 2 + 2, H * 0.16 + i * 28 * s + 2);
      ctx.fillStyle = mg.cor; ctx.fillText(mg.txt, W / 2, H * 0.16 + i * 28 * s);
    }
    ctx.globalAlpha = 1;
    if (this.modo === 'explorar') {
      ctx.globalAlpha = 1; ctx.font = '700 ' + Math.round(14 * s) + 'px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
      ctx.fillText('Arraste a tela para olhar em volta · analógico para andar · toque em EMPINAR PIPA para escolher sua pipa', W / 2, H * 0.9); ctx.shadowBlur = 0;
    } else if (this.modo === 'lancando') {
      ctx.font = '800 ' + Math.round(20 * s) + 'px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
      ctx.fillText(this.lt < 1.3 ? 'Preparando a pipa…' : 'Soltando linha…', W / 2, H * 0.14); ctx.shadowBlur = 0;
    } else if (eu && (eu.estado === 'caida' || eu.estado === 'cortada')) {
      ctx.font = '700 ' + Math.round(16 * s) + 'px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
      ctx.fillText(eu.estado === 'cortada' ? 'Sua pipa foi cortada · toque em RELANÇAR' : 'Pipa no chão · toque em RELANÇAR', W / 2, H * 0.84); ctx.shadowBlur = 0;
    } else if (this.dica > 0 && this.modo === 'empinando') {
      ctx.globalAlpha = Math.min(1, this.dica); ctx.font = '600 ' + Math.round(13 * s) + 'px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
      var tx = 'Arraste p/ CIMA: soltar linha  ·  p/ BAIXO: puxar  ·  TOQUES: desbicar  ·  solte + desbique = giro';
      ctx.fillText(tx, W / 2, H * 0.9); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
    this.desenharBanner(ctx, W, H);
    var En = P.Entrada;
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
