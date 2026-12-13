/* PIPA · renderizador 3D em Canvas 2D (sem bibliotecas).
   Sistema de coordenadas do mundo: x = direita, y = cima, z = frente (yaw 0 olha para +z).
   Desenha: céu com sol e nuvens, colinas distantes, terreno de parque com relevo/trilhas/grama, árvores,
   bancos, postes, figurantes empinando pipa, linhas grossas com desgaste, faíscas pequenas, pipas realistas e pessoas. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};
  var T = P.Terreno;

  var NEAR = 0.12;

  function Camera() {
    this.pos = [0, 1.65, 0]; this.yaw = 0; this.pitch = 0; this.fov = 70 * Math.PI / 180;
    this.w = 800; this.h = 450; this.foco = 400;
    this.f = [0, 0, 1]; this.r = [1, 0, 0]; this.u = [0, 1, 0];
  }
  Camera.prototype.atualizar = function (w, h) {
    this.w = w; this.h = h;
    this.foco = (h * 0.5) / Math.tan(this.fov * 0.5);
    var cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    this.f = [sy * cp, sp, cy * cp];
    this.r = [cy, 0, -sy];
    this.u = [-sy * sp, cp, -cy * sp];
  };
  /* mundo → câmera (xc, yc, zc) */
  Camera.prototype.cam = function (x, y, z, out) {
    var dx = x - this.pos[0], dy = y - this.pos[1], dz = z - this.pos[2];
    out[0] = dx * this.r[0] + dy * this.r[1] + dz * this.r[2];
    out[1] = dx * this.u[0] + dy * this.u[1] + dz * this.u[2];
    out[2] = dx * this.f[0] + dy * this.f[1] + dz * this.f[2];
    return out;
  };
  Camera.prototype.tela = function (c, out) {
    var k = this.foco / c[2];
    out[0] = this.w * 0.5 + c[0] * k; out[1] = this.h * 0.5 - c[1] * k;
    return out;
  };
  Camera.prototype.projetar = function (x, y, z, out) {
    var c = Camera._t; this.cam(x, y, z, c);
    if (c[2] < NEAR) return false;
    this.tela(c, out); out[2] = c[2];
    return true;
  };
  Camera._t = [0, 0, 0];


  /* ───── cenário fixo, gerado com semente ───── */
  function gerarCenario(seed) {
    var rnd = P.rng(seed || 11), arvores = [], arbustos = [], bancos = [], postes = [], bandeiras = [], nuvens = [], figurantes = [], i;
    // poucas árvores, em grupos nas bordas do campo (o centro fica aberto para empinar pipa)
    var grupos = [[-95, 30], [105, 10], [-60, -95], [70, -110], [10, -150], [150, 90], [-150, 80], [120, -40]];
    for (i = 0; i < grupos.length; i++) {
      var q = 3 + Math.floor(rnd() * 3);
      for (var k = 0; k < q; k++) {
        var bx = grupos[i][0] + (rnd() - 0.5) * 26, bz = grupos[i][1] + (rnd() - 0.5) * 26;
        var blobs = [];
        for (var b = 0; b < 6; b++) blobs.push([(rnd() - 0.5) * 0.9, (rnd() - 0.2) * 0.55, 0.32 + rnd() * 0.22]);
        var hv = Math.abs(Math.sin(bx * 12.9898 + bz * 78.233) * 43758.5453) % 1, tp = hv < 0.34 ? 0 : hv < 0.5 ? 1 : hv < 0.64 ? 2 : hv < 0.84 ? 3 : 4;
        arvores.push({ x: bx, z: bz, v: tp, h: (tp === 4 ? 9 : tp === 3 ? 8 : 6.5) + rnd() * 4.5, l: 2.6 + rnd() * 1.8, t: rnd(), blobs: blobs });
      }
    }
    for (i = 0; i < 16; i++) { var a = rnd() * 6.283, r = 40 + rnd() * 110; arbustos.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, s: 0.7 + rnd() * 0.8, t: rnd() }); }
    [[-9, -12, 0.1], [18, -23, -0.3], [-40, -20, 0.2], [55, -35, -0.4], [88, 76, 0.6]].forEach(function (b) { bancos.push({ x: b[0], z: b[1], yaw: b[2] }); });
    [[-4, -6], [26, -14], [-30, -17], [60, -33], [-70, -42]].forEach(function (p2) { postes.push({ x: p2[0], z: p2[1] }); });
    [[-16, 14, '#ff4b6e'], [22, 26, '#ffd23b']].forEach(function (b, n) { bandeiras.push({ x: b[0], z: b[1], cor: b[2], ph: n * 2 }); });
    for (i = 0; i < 14; i++) {
      var puffs = []; for (var u = 0; u < 6; u++) puffs.push([(u - 2.5) * 0.5 + (rnd() - 0.5) * 0.25, (rnd() - 0.5) * 0.18, 0.32 + rnd() * 0.22]);
      nuvens.push({ az: rnd() * 6.283, el: 0.16 + rnd() * 0.5, s: 0.05 + rnd() * 0.07, v: 0.3 + rnd() * 0.7, puffs: puffs });
    }
    [[-34, 22, 0], [43, 38, 1], [-72, 66, 2]].forEach(function (f, n) {
      figurantes.push({ x: f[0], z: f[1], cor: f[2], yaw: 0.25 * (n - 1), elev: 0.75 + 0.1 * n, L: 55 + 12 * n, kc: [['#ff3b6b', '#ffd23b', '#ff3b6b', '#ffd23b'], ['#2fd0ff', '#ffffff', '#2fd0ff', '#ffffff'], ['#7bdc6a', '#ffd23b', '#7bdc6a', '#2f6bff']][n] });
    });
    var predios = [], pr = P.rng((seed || 11) + 99);
    for (i = 0; i < 26; i++) {
      var az = (i / 26) * 6.283 + (pr() - 0.5) * 0.18, dd = 250 + pr() * 130, ti = Math.floor(pr() * 5), esc = 0.7 + pr() * 0.5;
      predios.push({ x: Math.sin(az) * dd, z: Math.cos(az) * dd, t: ti, w: (24 + pr() * 14) * esc, h: (30 + pr() * 34) * esc, d: dd });
    }
    return { predios: predios, arvores: arvores, arbustos: arbustos, bancos: bancos, postes: postes, bandeiras: bandeiras, nuvens: nuvens, figurantes: figurantes };
  }

  var ROWS = 48, COLS = 46, D = [];
  for (var di = 0; di <= ROWS; di++) D.push(1.5 * Math.pow(1.10, di));

  function Cena(opcoes) {
    opcoes = opcoes || {};
    this.cen = gerarCenario(opcoes.seed);
    this.espessura = opcoes.espessura || 1;
    var s = [-0.45, 0.62, -0.35], l = Math.sqrt(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]);
    this.sol = [s[0] / l, s[1] / l, s[2] / l];
    this.rabiolas = {};
    this.faiscas = [];
    this.nivelSerra = 0;
    this.t = 0;
    this.mv = new Float32Array((ROWS + 1) * (COLS + 1) * 6);
    this.tmp = [0, 0, 0]; this.tmp2 = [0, 0, 0]; this.tmp3 = [0, 0, 0]; this.nrm = [0, 0, 0];
  }

  Cena.prototype.ceu = function (ctx, cam) {
    var w = cam.w, h = cam.h, hor = h * 0.5 + Math.tan(cam.pitch) * cam.foco;
    var g = ctx.createLinearGradient(0, Math.min(hor, h) - h * 1.3, 0, hor);
    g.addColorStop(0, '#1d5fc0'); g.addColorStop(0.45, '#4a97e6'); g.addColorStop(0.82, '#a6d3f4'); g.addColorStop(1, '#e6f3fb');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, Math.max(0, Math.min(h, hor)) + 2);
    // sol com brilho
    var s = this.sol, a = this.tmp;
    if (cam.projetar(cam.pos[0] + s[0] * 1000, cam.pos[1] + s[1] * 1000, cam.pos[2] + s[2] * 1000, a)) {
      var rg = ctx.createRadialGradient(a[0], a[1], 0, a[0], a[1], cam.foco * 0.42);
      rg.addColorStop(0, 'rgba(255,247,214,0.85)'); rg.addColorStop(0.12, 'rgba(255,240,190,0.4)'); rg.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, w, Math.max(0, Math.min(h, hor)) + 2);
      ctx.fillStyle = '#fffdf0'; ctx.beginPath(); ctx.arc(a[0], a[1], cam.foco * 0.02, 0, 6.283); ctx.fill();
    }
    return hor;
  };

  /* nuvens: sprites macios desenhados uma vez */
  var SPRITES = null;
  function criarSprites() {
    SPRITES = [];
    if (typeof document === 'undefined') return;
    var rnd = P.rng(5);
    for (var v = 0; v < 4; v++) {
      var cv = document.createElement('canvas'); cv.width = 480; cv.height = 200; var x = cv.getContext('2d');
      var n = 6 + (v % 3), pf = [];
      for (var k = 0; k < n; k++) pf.push([70 + (k / (n - 1)) * 340 + (rnd() - 0.5) * 30, 118 - Math.sin(k / (n - 1) * Math.PI) * (28 + rnd() * 30) + (rnd() - 0.5) * 14, 40 + rnd() * 30 + Math.sin(k / (n - 1) * Math.PI) * 22]);
      var passes = [['rgba(150,175,208,0.55)', 14, 0], ['rgba(255,255,255,0.95)', -4, 1]];
      for (var q = 0; q < 2; q++) for (k = 0; k < n; k++) {
        var f = pf[k], cx = f[0], cy = f[1] + passes[q][1], r = f[2];
        var g = x.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
        var col = passes[q][0]; g.addColorStop(0, col); g.addColorStop(0.6, col.replace(/[\d.]+\)$/, q ? '0.7)' : '0.35)')); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.fill();
      }
      SPRITES.push(cv);
    }
  }

  Cena.prototype.nuvens = function (ctx, cam) {
    var c = this.cen.nuvens, t = this.t;
    for (var i = 0; i < c.length; i++) {
      var n = c[i], az = n.az + t * 0.004 * n.v, ce = Math.cos(n.el);
      var x = Math.sin(az) * ce * 500 + cam.pos[0], y = Math.sin(n.el) * 500 + cam.pos[1], z = Math.cos(az) * ce * 500 + cam.pos[2];
      if (!cam.projetar(x, y, z, this.tmp)) continue;
      var sw = n.s * cam.foco * 11, sh = sw * 220 / 512;
      if (this.tmp[0] < -sw || this.tmp[0] > cam.w + sw) continue;
      ctx.globalAlpha = 0.97; ctx.drawImage(P.Texturas.nuvem(i % 8), this.tmp[0] - sw / 2, this.tmp[1] - sh / 2, sw, sh);
    }
    ctx.globalAlpha = 1;
  };

  /* colinhas e linha de árvores ao longe */
  /* cidade ao longe (prédios, caixa-d'água e chaminé) em azul acinzentado, com janelinhas acesas ao cair da tarde */
  Cena.prototype.skyline = function (ctx, cam, hor) {
    var w = cam.w, az0 = cam.yaw + Math.atan((-w * 0.5) / cam.foco), az1 = cam.yaw + Math.atan((w * 0.5) / cam.foco), passo = 0.0105;
    var i0 = Math.floor(az0 / passo) - 1, i1 = Math.ceil(az1 / passo) + 1, hz = cam.h * 0.5 + Math.tan(cam.pitch) * cam.foco, ang = 0.0105 * cam.foco;
    for (var i = i0; i <= i1; i++) {
      var az = i * passo, dens = Math.sin(az * 0.9 + 1.3) + Math.sin(az * 2.3) * 0.5;
      if (dens < 0.15) continue;
      var h = 0.006 + hash(i, 4) * 0.020 * Math.min(1.4, dens) + (hash(i, 9) > 0.93 ? 0.016 : 0), x = w * 0.5 + Math.tan(az - cam.yaw) * cam.foco, top = hz - h * cam.foco * 1.0;
      var bw = ang * (0.8 + hash(i, 2) * 0.7), tom = 0.78 + hash(i, 3) * 0.2;
      ctx.fillStyle = 'rgba(' + Math.round(108 * tom) + ',' + Math.round(128 * tom) + ',' + Math.round(160 * tom) + ',0.92)';
      ctx.fillRect(x, top, bw, hor - top + 4);
      ctx.fillStyle = 'rgba(255,220,150,0.55)';
      for (var jy = top + 3; jy < hor - 3; jy += 5) if (hash(i, jy) > 0.72) ctx.fillRect(x + bw * 0.25, jy, Math.max(1, bw * 0.18), 1.6);
      if (hash(i, 12) > 0.95) { ctx.fillStyle = 'rgba(100,118,148,0.95)'; ctx.fillRect(x + bw * 0.4, top - h * cam.foco * 0.9, 1.5, h * cam.foco * 0.9); ctx.beginPath(); ctx.ellipse(x + bw * 0.4, top - h * cam.foco * 0.9, bw * 0.5, bw * 0.3, 0, 0, 6.283); ctx.fill(); }
    }
  };

  Cena.prototype.colinhas = function (ctx, cam, hor) {
    var w = cam.w, h = cam.h, camadas = [
      { cor: 'rgba(124,160,196,0.7)', base: 0.012, amp: 0.03, f: 2.1, ph: 0.6, jag: 0 },
      { cor: 'rgba(86,132,104,0.95)', base: 0.006, amp: 0.012, f: 3.7, ph: 2.0, jag: 0.006 }
    ];
    var skyline = this.skyline;
    for (var c = 0; c < camadas.length; c++) {
      var L = camadas[c];
      if (c === 1) skyline.call(this, ctx, cam, hor);
      ctx.fillStyle = L.cor; ctx.beginPath(); ctx.moveTo(0, hor + 4);
      for (var x = 0; x <= w + 10; x += 10) {
        var az = cam.yaw + Math.atan((x - w * 0.5) / cam.foco);
        var e = L.base + L.amp * (0.5 + 0.5 * Math.sin(az * L.f + L.ph) * Math.sin(az * 1.3 + 1)) + L.jag * Math.abs(Math.sin(az * 61 + c));
        ctx.lineTo(x, h * 0.5 - Math.tan(e - cam.pitch) * cam.foco);
      }
      ctx.lineTo(w + 10, hor + 4); ctx.closePath(); ctx.fill();
    }
  };

  /* terreno em malha polar (linhas = distâncias geométricas, colunas = ângulos) */
  Cena.prototype.chao = function (ctx, cam, hor, t) {
    var w = cam.w, h = cam.h, y0 = Math.max(0, Math.min(h, hor));
    var g = ctx.createLinearGradient(0, y0, 0, h);
    g.addColorStop(0, '#bcd9d0'); g.addColorStop(0.06, '#86b571'); g.addColorStop(1, '#4a8737');
    ctx.fillStyle = g; ctx.fillRect(0, y0, w, h - y0 + 1);
    var ang = Math.min(1.45, Math.atan(Math.tan(cam.fov * 0.5) * w / h) + 0.12), px = cam.pos[0], pz = cam.pos[2], mv = this.mv, C = this.tmp3, S = this.tmp;
    var i, j, n = 0, a, d, wx, wz, wy, sol = this.sol, nn = this.nrm;
    for (i = 0; i <= ROWS; i++) {
      d = D[i];
      for (j = 0; j <= COLS; j++) {
        a = cam.yaw + (j / COLS - 0.5) * 2 * ang;
        wx = px + Math.sin(a) * d; wz = pz + Math.cos(a) * d; wy = T.altura(wx, wz);
        cam.cam(wx, wy, wz, C);
        mv[n] = C[2]; if (C[2] >= NEAR) { var k = cam.foco / C[2]; mv[n + 1] = w * 0.5 + C[0] * k; mv[n + 2] = h * 0.5 - C[1] * k; }
        mv[n + 3] = wx; mv[n + 4] = wy; mv[n + 5] = wz; n += 6;
      }
    }
    var stride = (COLS + 1) * 6;
    for (i = ROWS - 1; i >= 0; i--) {
      var dm = D[i];
      for (j = 0; j < COLS; j++) {
        var o00 = i * stride + j * 6, o01 = o00 + 6, o10 = o00 + stride, o11 = o10 + 6;
        if (mv[o00] < NEAR || mv[o01] < NEAR || mv[o10] < NEAR || mv[o11] < NEAR) continue;
        var xa = mv[o00 + 1], xb = mv[o01 + 1], xc = mv[o10 + 1], xd = mv[o11 + 1];
        if ((xa < 0 && xb < 0 && xc < 0 && xd < 0) || (xa > w && xb > w && xc > w && xd > w)) continue;
        var cx = (mv[o00 + 3] + mv[o11 + 3]) * 0.5, cz = (mv[o00 + 5] + mv[o11 + 5]) * 0.5;
        var lum;
        if (dm < 90) { T.normal(cx, cz, nn); lum = 0.58 + 0.62 * Math.max(0, nn[0] * sol[0] + nn[1] * sol[1] + nn[2] * sol[2]); } else lum = 1.04;
        var ru = T.ruido(cx, cz), faixa = Math.sin(cx * 0.19 + cz * 0.07) * 0.5, corte = dm < 140 ? (Math.sin((cx * 0.9 + cz * 0.35) * 0.55) > 0 ? 0.045 : -0.045) : 0, grao = dm < 60 ? (hash(i, j) - 0.5) * 0.09 : 0, m = lum * (1 + 0.075 * ru + 0.035 * faixa + corte + grao);
        var r = 66 + 12 * ru, gg = 136 + 16 * ru, bb = 52, tr = T.terra(cx, cz);
        if (tr > 0.02) { r += (176 - r) * tr; gg += (146 - gg) * tr; bb += (104 - bb) * tr; }
        r *= m; gg *= m; bb *= m;
        var hz = 1 - Math.exp(-dm / 230), hz8 = hz * 0.82;
        r += (203 - r) * hz8; gg += (228 - gg) * hz8; bb += (238 - bb) * hz8;
        ctx.fillStyle = 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (bb | 0) + ')';
        // as bordas se sobrepõem um pouquinho para não aparecerem costuras entre os quadrados
        ctx.beginPath(); ctx.moveTo(xa - 0.5, mv[o00 + 2] + 1.2); ctx.lineTo(xb + 0.5, mv[o01 + 2] + 1.2); ctx.lineTo(xd + 0.5, mv[o11 + 2]); ctx.lineTo(xc - 0.5, mv[o10 + 2]); ctx.closePath(); ctx.fill();
      }
    }
    this.tufos(ctx, cam, t);
  };

  function hash(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }

  /* tufos de grama e florzinhas perto da câmera */
  Cena.prototype.tufos = function (ctx, cam, t) {
    var cel = 0.36, R = 9.5, px = cam.pos[0], pz = cam.pos[2], i0 = Math.floor((px - R) / cel), i1 = Math.floor((px + R) / cel), j0 = Math.floor((pz - R) / cel), j1 = Math.floor((pz + R) / cel);
    var f = cam.f, a = this.tmp, b = this.tmp2, ve = this.vento || { dx: 0, dz: 1, vel: 5 }, bal = Math.min(1, ve.vel / 8) * 0.05;
    var escuros = [], claros = [], flores = [];
    for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) {
      var hx = hash(i, j), hz = hash(j + 7.3, i - 3.1), x = (i + hx) * cel, z = (j + hz) * cel;
      var rx = x - px, rz = z - pz, dd = rx * rx + rz * rz;
      if (dd > R * R || rx * f[0] + rz * f[2] < -0.5) continue;
      if (T.terra(x, z) > 0.35) continue;
      var y = T.altura(x, z), sw = Math.sin(t * 2.4 + i * 0.7 + j * 0.3) * 0.02 + bal;
      for (var k = 0; k < 5; k++) {
        var an = (hash(i + k, j) - 0.5) * 2.4, hh = 0.09 + hash(i, j + k) * 0.15;
        var ex = x + Math.sin(an) * 0.07 + ve.dx * sw * 2, ez = z + Math.cos(an) * 0.03 + ve.dz * sw * 2;
        (((i + j + k) & 1) ? claros : escuros).push(x + (k - 1) * 0.04, y, z, ex, y + hh, ez);
      }
      if (hx > 0.93) flores.push(x, y + 0.05, z, hx > 0.97 ? 0 : 1);
    }
    // cada folha em duas metades (base escura, ponta clara) para dar volume; espessura cresce perto da câmera
    var tipos = [escuros, claros], base = ['#1b4719', '#35792a'], ponta = ['#47922f', '#93cc55'];
    ctx.lineCap = 'round';
    for (var q = 0; q < 2; q++) {
      var L = tipos[q]; if (!L.length) continue;
      for (var fase = 0; fase < 2; fase++) {
        ctx.strokeStyle = fase ? ponta[q] : base[q]; ctx.lineWidth = fase ? 1.3 : 1.7; ctx.beginPath();
        for (var n = 0; n < L.length; n += 6) {
          var mx = (L[n] + L[n + 3]) / 2, my = (L[n + 1] + L[n + 4]) / 2, mz = (L[n + 2] + L[n + 5]) / 2;
          var x0 = fase ? mx : L[n], y0 = fase ? my : L[n + 1], z0 = fase ? mz : L[n + 2], x1 = fase ? L[n + 3] : mx, y1 = fase ? L[n + 4] : my, z1 = fase ? L[n + 5] : mz;
          if (!cam.projetar(x0, y0, z0, a) || !cam.projetar(x1, y1, z1, b)) continue;
          ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
        }
        ctx.stroke();
      }
    }
    for (var m = 0; m < flores.length; m += 4) {
      if (!cam.projetar(flores[m], flores[m + 1], flores[m + 2], a)) continue;
      ctx.fillStyle = flores[m + 3] === 0 ? '#ffffff' : '#ffd84a';
      var rr = Math.max(1, 0.03 * cam.foco / a[2]); ctx.beginPath(); ctx.arc(a[0], a[1], rr, 0, 6.283); ctx.fill();
    }
  };

  /* segmento do mundo com recorte no plano próximo */
  Cena.prototype.linhaMundo = function (ctx, cam, x1, y1, z1, x2, y2, z2) {
    var c1 = this.tmp3, c2 = Cena._c2 || (Cena._c2 = [0, 0, 0]);
    cam.cam(x1, y1, z1, c1); cam.cam(x2, y2, z2, c2);
    if (c1[2] < NEAR && c2[2] < NEAR) return;
    var ax = c1[0], ay = c1[1], az = c1[2], bx = c2[0], by = c2[1], bz = c2[2];
    if (az < NEAR) { var t = (NEAR - az) / (bz - az); ax += (bx - ax) * t; ay += (by - ay) * t; az = NEAR; }
    else if (bz < NEAR) { var t2 = (NEAR - bz) / (az - bz); bx += (ax - bx) * t2; by += (ay - by) * t2; bz = NEAR; }
    var k1 = cam.foco / az, k2 = cam.foco / bz;
    ctx.beginPath(); ctx.moveTo(cam.w * 0.5 + ax * k1, cam.h * 0.5 - ay * k1); ctx.lineTo(cam.w * 0.5 + bx * k2, cam.h * 0.5 - by * k2); ctx.stroke();
  };

  function poli(ctx, cam, pts, fill, stroke) {
    var s = [0, 0, 0], c = [0, 0, 0], i;
    ctx.beginPath();
    for (i = 0; i < pts.length; i++) { cam.cam(pts[i][0], pts[i][1], pts[i][2], c); if (c[2] < NEAR) return; cam.tela(c, s); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); }
    ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  var CP = [['#2c6a34', '#3b8140', '#4d9a48'], ['#2f6a3c', '#3f8546', '#58a152'], ['#33702f', '#468c3c', '#62a84a']];

  Cena.prototype.cenario = function (ctx, cam, vento, pessoas) {
    var cen = this.cen, p = this.tmp, i, list = [], sol = this.sol;
    function dist(o) { var dx = o.x - cam.pos[0], dz = o.z - cam.pos[2]; return dx * dx + dz * dz; }
    for (i = 0; i < cen.arvores.length; i++) list.push({ d: dist(cen.arvores[i]), t: 0, o: cen.arvores[i] });
    if (cen.predios) for (i = 0; i < cen.predios.length; i++) list.push({ d: dist(cen.predios[i]), t: 7, o: cen.predios[i] });
    for (i = 0; i < cen.arbustos.length; i++) list.push({ d: dist(cen.arbustos[i]), t: 1, o: cen.arbustos[i] });
    for (i = 0; i < cen.bancos.length; i++) list.push({ d: dist(cen.bancos[i]), t: 2, o: cen.bancos[i] });
    for (i = 0; i < cen.postes.length; i++) list.push({ d: dist(cen.postes[i]), t: 3, o: cen.postes[i] });
    for (i = 0; i < cen.bandeiras.length; i++) list.push({ d: dist(cen.bandeiras[i]), t: 4, o: cen.bandeiras[i] });
    for (i = 0; i < cen.figurantes.length; i++) list.push({ d: dist(cen.figurantes[i]), t: 5, o: cen.figurantes[i] });
    if (pessoas) for (i = 0; i < pessoas.length; i++) list.push({ d: dist(pessoas[i].est), t: 6, o: pessoas[i] });
    list.sort(function (x, y) { return y.d - x.d; });
    var sr = sol[0] * cam.r[0] + sol[2] * cam.r[2], su = sol[0] * cam.u[0] + sol[1] * cam.u[1] + sol[2] * cam.u[2];
    for (i = 0; i < list.length; i++) {
      var it = list[i], o = it.o, gy;
      if (it.t === 6) { P.Humano.desenhar(ctx, cam, o.est, o.opt); continue; }
      if (it.t === 7) {
        if (!cam.projetar(o.x, 0, o.z, p)) continue;
        var kk = cam.foco / p[2], B = P.Texturas.predio(o.t, 0.72), pw = o.w * kk * (256 / B.larg), phh = pw / B.asp * (B.larg / 256) * 1.0;
        var altPx = o.h * kk, wPx = o.w * kk, esc2 = wPx / B.larg;
        if (p[0] < -wPx * 2 || p[0] > cam.w + wPx * 2) continue;
        ctx.drawImage(B.cv, p[0] - 128 * esc2, p[1] - 512 * (altPx / B.altura), 256 * esc2, 512 * (altPx / B.altura));
        continue;
      }
      gy = T.altura(o.x, o.z);
      if (!cam.projetar(o.x, gy, o.z, p)) continue;
      var k = cam.foco / p[2], bx = p[0], by = p[1], j;
      if (it.t === 0) {                                                  // árvore
        var th = o.h * k, cw = o.l * k;
        if (bx < -cw * 2 || bx > cam.w + cw * 2) continue;
        ctx.fillStyle = 'rgba(20,40,20,0.20)'; ctx.beginPath(); ctx.ellipse(bx - sol[0] * cw * 1.1, by + cw * 0.04, cw * 1.25, cw * 0.28, 0, 0, 6.283); ctx.fill();
        var X = P.Texturas, dd = Math.sqrt(it.d), nv = dd < 70 ? 0 : dd < 150 ? 1 : 2, im = X.arvore(o.v, nv);
        var hh = th * 1.2, ww = hh * (X.W / X.H) * (o.v === 3 ? 0.75 : 1), bal = Math.sin(this.t * 1.1 + o.x * 0.7) * 0.012 * (o.v === 4 ? 1.6 : 1);
        ctx.save(); ctx.translate(bx, by + hh * 0.03); ctx.transform(1, 0, bal, 1, 0, 0);
        ctx.drawImage(im, -ww / 2, -hh, ww, hh); ctx.restore();
      } else if (it.t === 1) {                                           // arbusto
        var rb = o.s * k * 2.3, dd2 = Math.sqrt(it.d), ba = P.Texturas.arbusto(o.t > 0.5 ? 1 : 0), bh = rb * 170 / 256;
        ctx.drawImage(ba, bx - rb / 2, by - bh * 0.92, rb, bh);
      } else if (it.t === 2) {                                           // banco
        var cy2 = Math.cos(o.yaw), sy2 = Math.sin(o.yaw), ax = cy2 * 0.85, az2 = -sy2 * 0.85, fx = sy2 * 0.24, fz = cy2 * 0.24;
        function pt(u, v, y) { return [o.x + ax * u + fx * v * 4.0 / 1, T.altura(o.x, o.z) + y, o.z + az2 * u + fz * v * 4.0 / 1]; }
        var sh = 'rgba(0,0,0,0.25)';
        poli(ctx, cam, [pt(-1, -1, 0.02), pt(1, -1, 0.02), pt(1, 1, 0.02), pt(-1, 1, 0.02)], 'rgba(20,40,20,0.18)');
        poli(ctx, cam, [pt(-1, -1, 0.0), pt(-1, -1, 0.42), pt(-1, 1, 0.42), pt(-1, 1, 0)], '#4a4a52');
        poli(ctx, cam, [pt(1, -1, 0.0), pt(1, -1, 0.42), pt(1, 1, 0.42), pt(1, 1, 0)], '#4a4a52');
        poli(ctx, cam, [pt(-1, 1, 0.45), pt(1, 1, 0.45), pt(1, 1, 0.9), pt(-1, 1, 0.9)], '#7a4f2e', sh);
        poli(ctx, cam, [pt(-1, -1, 0.45), pt(1, -1, 0.45), pt(1, 1, 0.45), pt(-1, 1, 0.45)], '#a06a3e', sh);
      } else if (it.t === 3) {                                           // poste
        var ph = 4.2 * k; ctx.strokeStyle = '#3d4350'; ctx.lineWidth = Math.max(1.2, 0.09 * k);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - ph); ctx.stroke();
        ctx.fillStyle = '#e9e6c8'; ctx.beginPath(); ctx.ellipse(bx, by - ph, Math.max(2, 0.25 * k), Math.max(1.5, 0.14 * k), 0, 0, 6.283); ctx.fill();
      } else if (it.t === 4) {                                           // bandeirola (mostra o vento)
        var hh = 3.2 * k, tt = this.t;
        ctx.strokeStyle = '#7a6a55'; ctx.lineWidth = Math.max(1, 0.06 * k); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - hh); ctx.stroke();
        var fw = Math.sin(tt * 6 + o.ph) * 0.05 + 0.25, vx = vento ? vento.dx : 0, vz = vento ? vento.dz : 1;
        var tx = cam.r[0] * vx + cam.r[2] * vz, dirx = Math.max(-1, Math.min(1, tx)) * 1.2 * k * (0.8 + fw);
        ctx.fillStyle = o.cor; ctx.beginPath(); ctx.moveTo(bx, by - hh); ctx.lineTo(bx + dirx, by - hh + 0.22 * k + Math.sin(tt * 7 + o.ph) * 0.06 * k); ctx.lineTo(bx, by - hh + 0.6 * k); ctx.closePath(); ctx.fill();
      } else if (it.t === 5) {                                           // figurante empinando pipa
        this.figurante(ctx, cam, o, vento, gy);
      }
    }
  };

  /* pessoa ao longe com a pipinha dela */
  Cena.prototype.figurante = function (ctx, cam, f, vento, gy) {
    var cy = Math.cos(f.yaw), sy = Math.sin(f.yaw), pit = f.elev * 0.85, cp = Math.cos(pit), sp = Math.sin(pit);
    var fw = [sy * cp, sp, cy * cp], r = [cy, 0, -sy], u = [-sy * sp, cp, -cy * sp];
    var olho = [f.x, gy + 1.62, f.z];
    var mD = [olho[0] + fw[0] * 0.45 + r[0] * 0.22 - u[0] * 0.30, olho[1] + fw[1] * 0.45 - u[1] * 0.30, olho[2] + fw[2] * 0.45 + r[2] * 0.22 - u[2] * 0.30];
    var mE = [olho[0] + fw[0] * 0.42 - r[0] * 0.2 - u[0] * 0.42, olho[1] + fw[1] * 0.42 - u[1] * 0.42, olho[2] + fw[2] * 0.42 - r[2] * 0.2 - u[2] * 0.42];
    var wx = vento ? vento.dx : 0, wz = vento ? vento.dz : 1, ce = Math.cos(f.elev);
    var kx = f.x + wx * ce * f.L + Math.sin(f.yaw) * 6, ky = gy + 1.6 + Math.sin(f.elev) * f.L, kz = f.z + wz * ce * f.L + Math.cos(f.yaw) * 6 * 0;
    P.Humano.desenhar(ctx, cam, { x: f.x, z: f.z, yaw: Math.atan2(kx - f.x, kz - f.z), pitch: pit, fase: 0, vx: 0, vz: 0, olho: olho, maoD: mD, maoE: mE, puxa: 0, cor: P.Humano.CORES[f.cor + 1], corLinha: '#e8e0cc' });
    var a = this.tmp, b = this.tmp2, N = 10, k;
    ctx.strokeStyle = 'rgba(245,245,245,0.8)'; ctx.lineWidth = 1.3; ctx.beginPath(); var up = true;
    for (k = 0; k <= N; k++) {
      var s = k / N, x = mD[0] + (kx - mD[0]) * s, y = mD[1] + (ky - mD[1]) * s - Math.sin(s * Math.PI) * 1.4, z = mD[2] + (kz - mD[2]) * s;
      if (cam.projetar(x, y, z, a)) { if (up) { ctx.moveTo(a[0], a[1]); up = false; } else ctx.lineTo(a[0], a[1]); } else up = true;
    }
    ctx.stroke();
    if (!cam.projetar(kx, ky, kz, a)) return;
    var q = 0.5 * 2.2 * cam.foco / a[2];
    var th = f.t = (f.t || 0) + 0.016, rot = Math.sin(th * 1.3 + f.x) * 0.25;
    ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(rot);
    var cc = f.kc;
    ctx.fillStyle = cc[0]; ctx.beginPath(); ctx.moveTo(0, -q * 0.9); ctx.lineTo(q * 0.65, 0); ctx.lineTo(0, 0); ctx.fill();
    ctx.fillStyle = cc[1]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(q * 0.65, 0); ctx.lineTo(0, q * 1.0); ctx.fill();
    ctx.fillStyle = cc[2]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, q * 1.0); ctx.lineTo(-q * 0.65, 0); ctx.fill();
    ctx.fillStyle = cc[3]; ctx.beginPath(); ctx.moveTo(0, -q * 0.9); ctx.lineTo(0, 0); ctx.lineTo(-q * 0.65, 0); ctx.fill();
    ctx.strokeStyle = cc[1]; ctx.lineWidth = Math.max(1, q * 0.07); ctx.beginPath(); ctx.moveTo(0, q * 1.0); ctx.quadraticCurveTo(q * 0.3, q * 1.5, -q * 0.1, q * 2.1); ctx.stroke();
    ctx.restore();
  };

  /* ───── linhas ───── */
  Cena.prototype.linha = function (ctx, cam, l, opt) {
    opt = opt || {};
    var n = l.n; if (n < 2) return;
    var a = this.tmp, b = this.tmp2, cor = l.pote.cor, esp = (opt.espessura || this.espessura), sol = this.sol;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var i, k;
    // sombra no chão (projetada pelo sol)
    if (!opt.semSombra) {
      ctx.strokeStyle = 'rgba(15,35,15,0.20)'; ctx.lineWidth = 1.6;
      for (i = 0; i < n - 1; i += 3) {
        var j = Math.min(n - 1, i + 3);
        if (l.Y[i] > 0.15 || l.Y[j] > 0.15) {
          var sxi = l.X[i] - sol[0] / sol[1] * l.Y[i], szi = l.Z[i] - sol[2] / sol[1] * l.Y[i], sxj = l.X[j] - sol[0] / sol[1] * l.Y[j], szj = l.Z[j] - sol[2] / sol[1] * l.Y[j];
          this.linhaMundo(ctx, cam, sxi, T.altura(sxi, szi) + 0.02, szi, sxj, T.altura(sxj, szj) + 0.02, szj);
        }
      }
    }
    // projeta a linha como curva suave (Catmull-Rom) pelos nós, para não aparecer em "gomos"; a ponta da mão pode ser a mão desenhada
    // suaviza o ziguezague de nós (sobras de oscilação do fio frouxo) antes de traçar a curva: 2 passadas de média 1-2-1
    var SX = this._sx || (this._sx = new Float32Array(MAXN)), SY = this._sy || (this._sy = new Float32Array(MAXN)), SZ = this._sz || (this._sz = new Float32Array(MAXN)), TX = this._tx || (this._tx = new Float32Array(MAXN)), TY = this._ty || (this._ty = new Float32Array(MAXN)), TZ = this._tz || (this._tz = new Float32Array(MAXN));
    for (k = 0; k < n; k++) { SX[k] = l.X[k]; SY[k] = l.Y[k]; SZ[k] = l.Z[k]; }
    if (l.maoVis) { SX[n - 1] = l.maoVis[0]; SY[n - 1] = l.maoVis[1]; SZ[n - 1] = l.maoVis[2]; }
    for (var sm = 0; sm < 2; sm++) {
      for (k = 1; k < n - 1; k++) { TX[k] = 0.25 * SX[k - 1] + 0.5 * SX[k] + 0.25 * SX[k + 1]; TY[k] = 0.25 * SY[k - 1] + 0.5 * SY[k] + 0.25 * SY[k + 1]; TZ[k] = 0.25 * SZ[k - 1] + 0.5 * SZ[k] + 0.25 * SZ[k + 1]; }
      for (k = 1; k < n - 1; k++) { SX[k] = TX[k]; SY[k] = TY[k]; SZ[k] = TZ[k]; }
    }
    var SUB = 3, tot = (n - 1) * SUB + 1, ps = this._ps || (this._ps = new Float32Array((MAXN * 4) * 3)), pk = this._pk || (this._pk = new Uint8Array(MAXN * 4));
    function nx(k, c3) { var kk = k < 0 ? 0 : (k > n - 1 ? n - 1 : k); return c3 === 0 ? SX[kk] : (c3 === 1 ? SY[kk] : SZ[kk]); }
    var m3 = [0, 0, 0];
    for (k = 0; k < tot; k++) {
      var seg = Math.min(n - 2, Math.floor(k / SUB)), u = k / SUB - seg, u2 = u * u, u3 = u2 * u;
      for (var c3 = 0; c3 < 3; c3++) {
        var p0 = nx(seg - 1, c3), p1 = nx(seg, c3), p2 = nx(seg + 1, c3), p3 = nx(seg + 2, c3);
        m3[c3] = 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
      }
      if (cam.projetar(m3[0], Math.max(0.02, m3[1]), m3[2], a)) { ps[k * 3] = a[0]; ps[k * 3 + 1] = a[1]; ps[k * 3 + 2] = a[2]; pk[k] = 1; } else pk[k] = 0;
    }
    var px = this._px || (this._px = new Float32Array(MAXN * 3)), ok = this._ok || (this._ok = new Uint8Array(MAXN));
    for (k = 0; k < n; k++) {
      var X = l.X[k], Y = l.Y[k], Z = l.Z[k];
      if (k === n - 1 && l.maoVis) { X = l.maoVis[0]; Y = l.maoVis[1]; Z = l.maoVis[2]; }
      if (cam.projetar(X, Y, Z, a)) { px[k * 3] = a[0]; px[k * 3 + 1] = a[1]; px[k * 3 + 2] = a[2]; ok[k] = 1; } else ok[k] = 0;
    }
    // espessura exagerada de propósito: precisa dar para ver a linha de longe
    for (var pass = 0; pass < 3; pass++) {
      ctx.strokeStyle = pass === 0 ? 'rgba(8,18,36,0.60)' : (pass === 1 ? cor : 'rgba(255,255,255,0.38)');
      for (k = 0; k < tot - 1; k++) {
        if (!pk[k] || !pk[k + 1]) continue;
        var z = (ps[k * 3 + 2] + ps[k * 3 + 5]) * 0.5, wpx = Math.max(1.1, Math.min(2.4, 0.008 * cam.foco / z)) * esp * (l.pote.d > 0.6 ? 1.25 : 1);
        ctx.lineWidth = pass === 0 ? wpx + 0.9 : (pass === 1 ? wpx : Math.max(0.7, wpx * 0.28));
        ctx.beginPath(); ctx.moveTo(ps[k * 3], ps[k * 3 + 1]); ctx.lineTo(ps[k * 3 + 3], ps[k * 3 + 4]); ctx.stroke();
      }
    }
    // trechos muito gastos ou quentes ganham uma marca discreta
    var tmax = P.Ajustes ? (P.Ajustes.TEMP_BASE + l.pote.capTerm * P.Ajustes.TEMP_POR_PONTO) : 300;
    for (var q = 0; q < n - 1; q++) {
      var ig = l.integ[q], cal = l.calor[q];
      if (ig < 0.8 || cal > tmax * 0.4) {
        if (!ok[q]) continue;
        var rr = Math.max(2, Math.min(7, 0.07 * cam.foco / px[q * 3 + 2]));
        var desg = Math.max(0, Math.min(1, (0.8 - ig) / 0.75)), quente = Math.max(0, Math.min(1, cal / tmax));
        ctx.fillStyle = quente > desg ? 'rgba(255,' + Math.round(190 - 100 * quente) + ',70,' + (0.3 + 0.4 * quente) + ')' : 'rgba(255,60,60,' + (0.25 + 0.5 * desg) + ')';
        ctx.beginPath(); ctx.arc(px[q * 3], px[q * 3 + 1], rr, 0, 6.283); ctx.fill();
      }
    }
  };
  var MAXN = 540;

  /* faíscas: pequenas, no ponto onde uma linha serra a outra */
  Cena.prototype.contatos = function (ctx, cam, mundo, dt) {
    var cand = mundo.cand, a = this.tmp, b = this.tmp2, nivel = 0, i, k;
    for (i = 0; i < cand.length; i++) {
      var c = cand[i];
      if (!c.ativo || c.N < 0.25 || c.s < 0.3) continue;
      var A = c.a, s = c.cs, ii = c.i;
      if (ii + 1 >= A.n) continue;
      var forca = c.N * c.s; if (forca > nivel) nivel = forca;
      var x = A.X[ii] + (A.X[ii + 1] - A.X[ii]) * s, y = A.Y[ii] + (A.Y[ii + 1] - A.Y[ii]) * s, z = A.Z[ii] + (A.Z[ii + 1] - A.Z[ii]) * s;
      var taxa = Math.min(26, 7 + forca * 1.2) * dt, q = Math.floor(taxa) + (Math.random() < taxa - Math.floor(taxa) ? 1 : 0);
      for (k = 0; k < q; k++) {
        var an = Math.random() * 6.283, vv = 0.8 + Math.random() * 1.8;
        this.faiscas.push({ x: x, y: y, z: z, vx: Math.cos(an) * vv, vy: Math.random() * 1.4, vz: Math.sin(an) * vv, t: 0.10 + Math.random() * 0.16, t0: 0.26 });
      }
      // pontinho de brilho no encontro
      if (cam.projetar(x, y, z, a)) {
        var gr = Math.max(1.4, Math.min(4, 0.035 * cam.foco / a[2])), fl = 0.55 + Math.random() * 0.35;
        ctx.fillStyle = 'rgba(255,244,205,' + fl + ')'; ctx.beginPath(); ctx.arc(a[0], a[1], gr, 0, 6.283); ctx.fill();
      }
    }
    this.nivelSerra = nivel;
    if (this.faiscas.length > 140) this.faiscas.splice(0, this.faiscas.length - 140);
    ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    for (var f = this.faiscas.length - 1; f >= 0; f--) {
      var p = this.faiscas[f];
      p.t -= dt; if (p.t <= 0) { this.faiscas.splice(f, 1); continue; }
      var px0 = p.x, py0 = p.y, pz0 = p.z;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 7 * dt;
      if (!cam.projetar(p.x, p.y, p.z, a) || !cam.projetar(px0, py0, pz0, b)) continue;
      ctx.strokeStyle = 'rgba(255,' + Math.round(220 + 30 * (p.t / p.t0)) + ',' + Math.round(150 + 60 * (p.t / p.t0)) + ',' + Math.min(1, p.t * 6) + ')';
      ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(a[0], a[1]); ctx.stroke();
    }
  };

  /* ───── pipa (papel de seda, varetas de bambu, cabresto e rabiola) ───── */
  Cena.prototype.pipa = function (ctx, cam, pipa, id, vento, dt, esc, cores) {
    esc = esc || 12.0;
    var d = pipa.def, R = pipa.R, sol = this.sol, cs = cores || P.Pipas.variantes[0].cores, a = this.tmp, b = this.tmp2;
    var M = P.Pipas.malha(d), v = d.visual, rv = v.rabiola;
    function W(l) { var x = l[0] * esc, y = l[1] * esc, z = l[2] * esc; return [pipa.p[0] + R[0] * x + R[1] * y + R[2] * z, pipa.p[1] + R[3] * x + R[4] * y + R[5] * z, pipa.p[2] + R[6] * x + R[7] * y + R[8] * z]; }
    var cab = W(d.cabresto), i, k;
    // sombra no chão
    var gx = pipa.p[0] - sol[0] / sol[1] * pipa.p[1], gz = pipa.p[2] - sol[2] / sol[1] * pipa.p[1];
    if (cam.projetar(gx, T.altura(gx, gz), gz, a)) {
      var sr = Math.max(2, 0.6 * esc * d.w * cam.foco / a[2]);
      ctx.fillStyle = 'rgba(15,35,15,0.20)'; ctx.beginPath(); ctx.ellipse(a[0], a[1], sr, sr * 0.3, 0, 0, 6.283); ctx.fill();
    }
    // rabiola (só para o desenho)
    var rb = this.rabiolas[id], ancora = W(M.ancora), seg = rv.seg * esc;
    if (!rb || rb.length !== rv.n) { rb = this.rabiolas[id] = []; for (i = 0; i < rv.n; i++) rb.push([ancora[0], ancora[1] - i * seg, ancora[2]]); }
    rb[0] = ancora;
    var wx = vento ? vento.dx : 0, wz = vento ? vento.dz : 1, vs = vento ? vento.vel : 5;
    for (k = 1; k < rb.length; k++) {
      var q = rb[k];
      q[0] += (wx * vs * 0.1 + (Math.sin(this.t * 5 + k) * 0.25)) * dt - pipa.v[0] * dt * 0.05;
      q[1] -= 1.2 * dt; q[2] += (wz * vs * 0.1 + Math.cos(this.t * 4.3 + k * 1.3) * 0.25) * dt;
      var p0 = rb[k - 1], dx = q[0] - p0[0], dy = q[1] - p0[1], dz = q[2] - p0[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      q[0] = p0[0] + dx / L * seg; q[1] = p0[1] + dy / L * seg; q[2] = p0[2] + dz / L * seg;
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (var m = 1; m < rb.length; m++) {
      if (!cam.projetar(rb[m - 1][0], rb[m - 1][1], rb[m - 1][2], a) || !cam.projetar(rb[m][0], rb[m][1], rb[m][2], b)) continue;
      var lw = Math.max(1.8, rv.larg * esc * cam.foco / b[2]) * (1 - m * 0.015);
      ctx.strokeStyle = rv.estilo === 'fita' ? cs[(m >> 2) % 2 ? 1 : 0] : cs[(m >> 1) % 4]; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      if (rv.estilo === 'tiras' && (m & 1) === 0) {                      // lacinhos de pano
        ctx.strokeStyle = cs[(m >> 1) % 4]; ctx.lineWidth = Math.max(1, lw * 0.55);
        ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - lw * 1.3, b[1] + lw * 0.8); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] + lw * 1.3, b[1] + lw * 0.8); ctx.stroke();
      }
    }
    var nz = [R[2], R[5], R[8]];
    var vis = (cam.pos[0] - pipa.p[0]) * nz[0] + (cam.pos[1] - pipa.p[1]) * nz[1] + (cam.pos[2] - pipa.p[2]) * nz[2] > 0;
    cam.cam(pipa.p[0], pipa.p[1], pipa.p[2], this.tmp3); var zc = Math.max(0.5, this.tmp3[2]);
    var pa = [0, 0, 0], pb = [0, 0, 0], pc = [0, 0, 0];
    var vareta = function (alfa) {
      ctx.strokeStyle = 'rgba(196,150,84,' + alfa + ')'; ctx.lineWidth = Math.max(1.2, 0.011 * esc * cam.foco / zc);
      ctx.beginPath();
      for (var s = 0; s < M.varetas.length; s++) {
        var up = true, vp = M.varetas[s];
        for (var z = 0; z < vp.length; z++) { var wp = W(vp[z]); if (cam.projetar(wp[0], wp[1], wp[2], pc)) { if (up) { ctx.moveTo(pc[0], pc[1]); up = false; } else ctx.lineTo(pc[0], pc[1]); } else up = true; }
      }
      ctx.stroke();
    };
    if (!vis) vareta(0.95);
    // painéis de papel, com luz e translucidez
    var P3 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bordaCor = 'rgba(255,255,255,0.75)';
    for (var tt = 0; tt < M.tris.length; tt++) {
      var T3 = M.tris[tt], w0 = W(T3.p[0]), w1 = W(T3.p[1]), w2 = W(T3.p[2]);
      if (!cam.projetar(w0[0], w0[1], w0[2], pa) || !cam.projetar(w1[0], w1[1], w1[2], pb) || !cam.projetar(w2[0], w2[1], w2[2], pc)) continue;
      var ux = w1[0] - w0[0], uy = w1[1] - w0[1], uz = w1[2] - w0[2], vx = w2[0] - w0[0], vy = w2[1] - w0[1], vz = w2[2] - w0[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, nl = Math.sqrt(nx * nx + ny * ny + nzz * nzz) || 1; nx /= nl; ny /= nl; nzz /= nl;
      if (nx * (cam.pos[0] - w0[0]) + ny * (cam.pos[1] - w0[1]) + nzz * (cam.pos[2] - w0[2]) < 0) { nx = -nx; ny = -ny; nzz = -nzz; }
      var ld = nx * sol[0] + ny * sol[1] + nzz * sol[2];
      var cor = cs[T3.c % cs.length];
      ctx.fillStyle = P.Humano.mod(cor, ld >= 0 ? 0.66 + 0.46 * ld : 1.16 + 0.22 * Math.min(1, -ld));
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.lineTo(pc[0], pc[1]); ctx.closePath(); ctx.fill();
      var cx = (pa[0] + pb[0] + pc[0]) / 3, cy = (pa[1] + pb[1] + pc[1]) / 3;
      if (v.enfeite === 'losango' || v.enfeite === 'borda') {
        var kk = v.enfeite === 'borda' ? 0.72 : 0.46;
        ctx.fillStyle = 'rgba(255,255,255,' + (v.enfeite === 'borda' ? 0.20 : 0.26) + ')'; ctx.beginPath();
        ctx.moveTo(cx + (pa[0] - cx) * kk, cy + (pa[1] - cy) * kk); ctx.lineTo(cx + (pb[0] - cx) * kk, cy + (pb[1] - cy) * kk); ctx.lineTo(cx + (pc[0] - cx) * kk, cy + (pc[1] - cy) * kk); ctx.closePath(); ctx.fill();
      } else if (v.enfeite === 'listras') {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        for (var ls = 0.75; ls > 0.3; ls -= 0.3) { ctx.beginPath(); ctx.moveTo(cx + (pa[0] - cx) * ls, cy + (pa[1] - cy) * ls); ctx.lineTo(cx + (pb[0] - cx) * ls, cy + (pb[1] - cy) * ls); ctx.lineTo(cx + (pc[0] - cx) * ls, cy + (pc[1] - cy) * ls); ctx.closePath(); ctx.fill(); }
      }
      ctx.strokeStyle = 'rgba(30,20,20,0.26)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.lineTo(pc[0], pc[1]); ctx.closePath(); ctx.stroke();
    }
    if (v.enfeite === 'estrela') {                                        // estrela de papel colada no meio
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath();
      for (k = 0; k < 8; k++) { var rr = (k & 1) ? 0.035 : 0.09, an = k * Math.PI / 4, wp = W([M.centro[0] + Math.cos(an) * rr * d.w, M.centro[1] + Math.sin(an) * rr * d.h, 0.04]); if (!cam.projetar(wp[0], wp[1], wp[2], pa)) continue; if (k) ctx.lineTo(pa[0], pa[1]); else ctx.moveTo(pa[0], pa[1]); }
      ctx.closePath(); ctx.fill();
    }
    // borda de papel dobrada
    ctx.strokeStyle = bordaCor; ctx.lineWidth = Math.max(1, 0.012 * esc * cam.foco / zc * (v.enfeite === 'borda' ? 1.7 : 1)); ctx.beginPath();
    var upc = true;
    for (k = 0; k <= M.cont.length; k++) { var wc = W(M.cont[k % M.cont.length]); if (cam.projetar(wc[0], wc[1], wc[2], pa)) { if (upc) { ctx.moveTo(pa[0], pa[1]); upc = false; } else ctx.lineTo(pa[0], pa[1]); } else upc = true; }
    ctx.stroke();
    if (vis) vareta(0.38);
    // cabresto
    ctx.strokeStyle = 'rgba(240,240,240,0.8)'; ctx.lineWidth = 1;
    if (cam.projetar(cab[0], cab[1], cab[2], pc)) {
      ctx.beginPath();
      for (k = 0; k < M.cabrestoPts.length; k++) { var wb = W(M.cabrestoPts[k]); if (cam.projetar(wb[0], wb[1], wb[2], pa)) { ctx.moveTo(pc[0], pc[1]); ctx.lineTo(pa[0], pa[1]); } }
      ctx.stroke();
    }
    pipa._tela = cam.projetar(pipa.p[0], pipa.p[1], pipa.p[2], a) ? [a[0], a[1], a[2]] : null;
  };

  /* ───── quadro completo ───── */
  /* ───── vida no parque: bando de pássaros, borboletas e pólen no ar ───── */
  Cena.prototype.vida = function (ctx, cam, vento) {
    var t = this.t, p = [0, 0, 0], q = [0, 0, 0], i, k;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // bando de pássaros em círculos largos, com batida de asas
    for (k = 0; k < 2; k++) {
      var cx0 = k ? -60 : 70, cz0 = k ? 120 : 160, rr = k ? 40 : 55, w = k ? 0.11 : -0.08;
      for (i = 0; i < 7; i++) {
        var a = t * w + i * 0.22 + k * 2, x = cx0 + Math.cos(a) * rr + i * 1.3, z = cz0 + Math.sin(a) * rr, y = 34 + k * 9 + Math.sin(t * 0.3 + i) * 3 + i * 0.7;
        if (!cam.projetar(x, y, z, p)) continue;
        var s = Math.max(2, 150 / p[2]), fl = Math.sin(t * (7 + i * 0.4) + i * 1.7), hd = -Math.sin(a) * (w > 0 ? 1 : -1);
        var ca = Math.cos(hd), sa = Math.sin(hd);
        ctx.strokeStyle = 'rgba(25,30,40,0.85)'; ctx.lineWidth = Math.max(1, s * 0.22);
        ctx.beginPath(); ctx.moveTo(p[0] - s * ca, p[1] - s * 0.3 * fl - s * sa * 0.2); ctx.quadraticCurveTo(p[0] - s * 0.4, p[1] - s * (0.28 + 0.25 * fl), p[0], p[1]);
        ctx.quadraticCurveTo(p[0] + s * 0.4, p[1] - s * (0.28 + 0.25 * fl), p[0] + s * ca, p[1] - s * 0.3 * fl + s * sa * 0.2); ctx.stroke();
      }
    }
    // borboletas perto do chão, voando em oito
    var gy = P.Terreno ? 0 : 0;
    for (i = 0; i < 6; i++) {
      var bx = -14 + i * 7.5 + Math.sin(t * 0.5 + i) * 3, bz = 8 + (i % 3) * 7 + Math.cos(t * 0.37 + i * 2) * 3, by = 1.0 + 0.5 * Math.sin(t * 1.3 + i * 3);
      if (!cam.projetar(bx, by, bz, p) || p[2] > 40) continue;
      var bs = Math.max(1.5, 14 / p[2]), ba = Math.abs(Math.sin(t * 14 + i * 5)), cor = ['#ffb43b', '#ffffff', '#ff7ab8', '#7ad0ff', '#ffe14b', '#ffffff'][i];
      ctx.fillStyle = cor; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.ellipse(p[0] - bs * 0.5 * ba, p[1], bs * 0.6 * ba + 0.3, bs * 0.8, -0.4, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.ellipse(p[0] + bs * 0.5 * ba, p[1], bs * 0.6 * ba + 0.3, bs * 0.8, 0.4, 0, 6.283); ctx.fill();
    }
    // pólen/fiapos de grama levados pelo vento
    var vx = vento ? vento.dx : 0, vz = vento ? vento.dz : 1;
    for (i = 0; i < 40; i++) {
      var ph = (t * 0.045 + hash(i, 1)) % 1, px = cam.pos[0] + (hash(i, 2) - 0.5) * 36 + vx * (ph - 0.5) * 30, pz = cam.pos[2] + 3 + hash(i, 3) * 34 + vz * (ph - 0.5) * 30, py = 0.4 + hash(i, 4) * 6 + Math.sin(t + i) * 0.3;
      if (!cam.projetar(px, py, pz, p)) continue;
      ctx.fillStyle = 'rgba(255,255,235,' + (0.55 * Math.sin(Math.PI * ph)) + ')'; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.8, 5 / p[2]), 0, 6.283); ctx.fill();
    }
    ctx.restore();
  };

  /* acabamento: calor do sol no canto e vinheta suave */
  Cena.prototype.acabamento = function (ctx, cam) {
    var w = cam.w, h = cam.h;
    var g = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.45, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,20,30,0.34)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    var sx = cam.cam(cam.pos[0] + this.sol[0] * 100, cam.pos[1] + this.sol[1] * 100, cam.pos[2] + this.sol[2] * 100, [0, 0, 0]);
    if (sx[2] > 0) { var px = w / 2 + sx[0] / sx[2] * cam.foco, py = h / 2 - sx[1] / sx[2] * cam.foco, gg = ctx.createRadialGradient(px, py, 0, px, py, Math.max(w, h) * 0.6); gg.addColorStop(0, 'rgba(255,240,200,0.30)'); gg.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = gg; ctx.fillRect(0, 0, w, h); }
  };

  Cena.prototype.desenhar = function (ctx, cam, mundo, o) {
    o = o || {};
    this.t += o.dt || 0;
    this.vento = mundo ? mundo.vento : null;
    var hor = this.ceu(ctx, cam);
    this.nuvens(ctx, cam);
    this.colinhas(ctx, cam, hor);
    this.chao(ctx, cam, hor, this.t);
    // objetos com profundidade: pessoas e cenário ordenados juntos; linhas e pipas ordenadas entre si
    var itens = [], i;
    var pessoas = o.pessoas || null;
    this.cenario(ctx, cam, this.vento, pessoas);
    this.vida(ctx, cam, this.vento);
    if (!mundo) { this.acabamento(ctx, cam); return; }
    for (i = 0; i < mundo.linhas.length; i++) { var l = mundo.linhas[i], mid = l.n >> 1; itens.push({ d: Math.pow(l.X[mid] - cam.pos[0], 2) + Math.pow(l.Y[mid] - cam.pos[1], 2) + Math.pow(l.Z[mid] - cam.pos[2], 2), l: l }); }
    for (i = 0; i < mundo.combatentes.length; i++) { var c = mundo.combatentes[i]; itens.push({ d: Math.pow(c.pipa.p[0] - cam.pos[0], 2) + Math.pow(c.pipa.p[1] - cam.pos[1], 2) + Math.pow(c.pipa.p[2] - cam.pos[2], 2), c: c }); }
    itens.sort(function (a, b) { return b.d - a.d; });
    for (i = 0; i < itens.length; i++) {
      if (itens[i].l) this.linha(ctx, cam, itens[i].l, o);
      else if (!o.semPipas) this.pipa(ctx, cam, itens[i].c.pipa, itens[i].c.id, mundo.vento, o.dt || 0, o.escalaPipa, o.coresPipa ? o.coresPipa[itens[i].c.id] : null);
    }
    this.contatos(ctx, cam, mundo, o.dt || 0);
    this.acabamento(ctx, cam);
  };

  P.Camera = Camera;
  P.Cena = Cena;
})();
