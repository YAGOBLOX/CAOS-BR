/* PIPA · renderizador 3D em Canvas 2D (sem bibliotecas).
   Sistema de coordenadas do mundo: x = direita, y = cima, z = frente (yaw 0 olha para +z).
   Desenha: céu, nuvens, montanhas, chão plano com grade, árvores/casas/bandeirolas, linhas (com desgaste,
   calor e faíscas), pipas com rabiola, a mão e o pote em primeira pessoa. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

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
    var rnd = P.rng(seed || 11), arv = [], casas = [], bandeiras = [], nuvens = [], montes = [];
    for (var i = 0; i < 70; i++) {
      var a = rnd() * Math.PI * 2, r = 70 + rnd() * 190;
      arv.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, h: 5 + rnd() * 6, l: 2.5 + rnd() * 2.5, t: rnd() });
    }
    for (var j = 0; j < 14; j++) {
      var b = rnd() * Math.PI * 2, rr = 110 + rnd() * 120;
      casas.push({ x: Math.sin(b) * rr, z: Math.cos(b) * rr, w: 7 + rnd() * 6, h: 4 + rnd() * 3, d: 6 + rnd() * 5, cor: ['#d9c8a6', '#c9d6dd', '#e0b9a0', '#b8c9a6'][j % 4], tel: ['#b5503a', '#8a8f99', '#a8603a'][j % 3] });
    }
    for (var k = 0; k < 9; k++) bandeiras.push({ x: -14 + k * 3.5, z: 9 + (k % 2) * 2, cor: ['#ff4b6e', '#ffd23b', '#2fd0ff', '#7bdc6a'][k % 4], ph: rnd() * 6 });
    for (var n = 0; n < 16; n++) nuvens.push({ az: rnd() * Math.PI * 2, el: 0.18 + rnd() * 0.55, s: 0.05 + rnd() * 0.09, v: 0.3 + rnd() * 0.7 });
    for (var m = 0; m < 48; m++) montes.push(0.015 + 0.03 * Math.abs(Math.sin(m * 0.55 + 1)) + 0.012 * Math.abs(Math.sin(m * 1.7)));
    return { arv: arv, casas: casas, bandeiras: bandeiras, nuvens: nuvens, montes: montes };
  }

  function Cena(opcoes) {
    opcoes = opcoes || {};
    this.cen = gerarCenario(opcoes.seed);
    this.espessura = opcoes.espessura || 1;       // multiplicador visual da espessura da linha
    this.sol = [0.5, 0.7, 0.45];
    this.rabiolas = {};
    this.faiscas = [];
    this.t = 0;
    this.tmp = [0, 0, 0]; this.tmp2 = [0, 0, 0]; this.tmp3 = [0, 0, 0];
  }

  Cena.prototype.ceu = function (ctx, cam) {
    var w = cam.w, h = cam.h, hor = h * 0.5 + Math.tan(cam.pitch) * cam.foco;
    var g = ctx.createLinearGradient(0, Math.min(hor, h) - h * 1.2, 0, hor);
    g.addColorStop(0, '#2f7fd6'); g.addColorStop(0.55, '#6db6f0'); g.addColorStop(1, '#cfeaff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, Math.max(0, Math.min(h, hor)) + 1);
    return hor;
  };

  Cena.prototype.nuvens = function (ctx, cam) {
    var c = this.cen.nuvens, t = this.t;
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    for (var i = 0; i < c.length; i++) {
      var n = c[i], az = n.az + t * 0.004 * n.v, ce = Math.cos(n.el);
      var x = Math.sin(az) * ce * 500 + cam.pos[0], y = Math.sin(n.el) * 500 + cam.pos[1], z = Math.cos(az) * ce * 500 + cam.pos[2];
      if (!cam.projetar(x, y, z, this.tmp)) continue;
      var s = n.s * cam.foco * 1.6;
      for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(this.tmp[0] + (k - 1.5) * s * 0.55, this.tmp[1] + (k % 2) * s * 0.08, s * (0.45 + (k % 3) * 0.12), s * 0.22, 0, 0, 6.283); ctx.fill(); }
    }
  };

  Cena.prototype.montanhas = function (ctx, cam, hor) {
    var m = this.cen.montes, N = m.length, w = cam.w;
    ctx.beginPath(); ctx.moveTo(0, hor + 1);
    for (var i = 0; i <= N; i++) {
      var az = i / N * Math.PI * 2, d = az - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      var sx = w * 0.5 + Math.tan(d) * cam.foco;
      ctx.lineTo(sx, hor - m[i % N] * cam.foco * 1.0);
    }
    ctx.lineTo(w, hor + 1); ctx.closePath();
    // desenha só as faixas visíveis (o laço acima mistura voltas): preenche ordenado por x
    ctx.fillStyle = 'rgba(96,126,150,0.65)';
    var pts = [];
    for (var j = 0; j < N * 3; j++) {
      var a2 = j / (N * 3) * Math.PI * 2, dd = a2 - cam.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      if (Math.abs(dd) > 1.45) continue;
      var h0 = m[Math.floor(j / 3) % N], h1 = m[(Math.floor(j / 3) + 1) % N], fr = (j % 3) / 3;
      pts.push([w * 0.5 + Math.tan(dd) * cam.foco, hor - (h0 + (h1 - h0) * fr) * cam.foco]);
    }
    pts.sort(function (a, b) { return a[0] - b[0]; });
    ctx.beginPath(); ctx.moveTo(0, hor + 1);
    if (pts.length) ctx.lineTo(pts[0][0] - 40, hor);
    for (var q = 0; q < pts.length; q++) ctx.lineTo(pts[q][0], pts[q][1]);
    if (pts.length) ctx.lineTo(pts[pts.length - 1][0] + 40, hor);
    ctx.lineTo(w, hor + 1); ctx.closePath(); ctx.fill();
  };

  Cena.prototype.chao = function (ctx, cam, hor) {
    var w = cam.w, h = cam.h, y0 = Math.max(0, Math.min(h, hor));
    var g = ctx.createLinearGradient(0, y0, 0, h);
    g.addColorStop(0, '#9dc98a'); g.addColorStop(0.18, '#6fae5a'); g.addColorStop(1, '#3f7f35');
    ctx.fillStyle = g; ctx.fillRect(0, y0, w, h - y0);
    // grade de 10 m (faixas do gramado)
    var cx = Math.round(cam.pos[0] / 10) * 10, cz = Math.round(cam.pos[2] / 10) * 10, R = 120, a = this.tmp, b = this.tmp2;
    ctx.lineWidth = 1;
    for (var pass = 0; pass < 2; pass++) {
      for (var i = -R; i <= R; i += 10) {
        var fade = 1 - Math.abs(i) / (R + 1);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.05 + 0.09 * fade) + ')';
        var x1, z1, x2, z2;
        if (pass === 0) { x1 = cx + i; z1 = cz - R; x2 = cx + i; z2 = cz + R; } else { x1 = cx - R; z1 = cz + i; x2 = cx + R; z2 = cz + i; }
        this.linhaMundo(ctx, cam, x1, 0, z1, x2, 0, z2);
      }
    }
    // campo central marcado (círculo de 25 m)
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
    ctx.beginPath(); var first = true;
    for (var k = 0; k <= 48; k++) {
      var an = k / 48 * Math.PI * 2;
      if (cam.projetar(Math.sin(an) * 25, 0, Math.cos(an) * 25, a)) { if (first) { ctx.moveTo(a[0], a[1]); first = false; } else ctx.lineTo(a[0], a[1]); } else first = true;
    }
    ctx.stroke();
  };

  /* segmento do mundo com recorte no plano próximo */
  Cena.prototype.linhaMundo = function (ctx, cam, x1, y1, z1, x2, y2, z2) {
    var c1 = this.tmp3, c2 = Cena._c2 || (Cena._c2 = [0, 0, 0]), s = Cena._s || (Cena._s = [0, 0, 0]);
    cam.cam(x1, y1, z1, c1); cam.cam(x2, y2, z2, c2);
    if (c1[2] < NEAR && c2[2] < NEAR) return;
    var ax = c1[0], ay = c1[1], az = c1[2], bx = c2[0], by = c2[1], bz = c2[2];
    if (az < NEAR) { var t = (NEAR - az) / (bz - az); ax += (bx - ax) * t; ay += (by - ay) * t; az = NEAR; }
    else if (bz < NEAR) { var t2 = (NEAR - bz) / (az - bz); bx += (ax - bx) * t2; by += (ay - by) * t2; bz = NEAR; }
    var k1 = cam.foco / az, k2 = cam.foco / bz;
    ctx.beginPath(); ctx.moveTo(cam.w * 0.5 + ax * k1, cam.h * 0.5 - ay * k1); ctx.lineTo(cam.w * 0.5 + bx * k2, cam.h * 0.5 - by * k2); ctx.stroke();
  };

  Cena.prototype.cenario = function (ctx, cam, vento) {
    var cen = this.cen, p = this.tmp, i, list = [];
    for (i = 0; i < cen.arv.length; i++) { var a = cen.arv[i]; list.push({ d: (a.x - cam.pos[0]) * (a.x - cam.pos[0]) + (a.z - cam.pos[2]) * (a.z - cam.pos[2]), t: 0, o: a }); }
    for (i = 0; i < cen.casas.length; i++) { var c = cen.casas[i]; list.push({ d: (c.x - cam.pos[0]) * (c.x - cam.pos[0]) + (c.z - cam.pos[2]) * (c.z - cam.pos[2]), t: 1, o: c }); }
    for (i = 0; i < cen.bandeiras.length; i++) { var bd = cen.bandeiras[i]; list.push({ d: (bd.x - cam.pos[0]) * (bd.x - cam.pos[0]) + (bd.z - cam.pos[2]) * (bd.z - cam.pos[2]), t: 2, o: bd }); }
    list.sort(function (x, y) { return y.d - x.d; });
    for (i = 0; i < list.length; i++) {
      var it = list[i], o = it.o;
      if (!cam.projetar(o.x, 0, o.z, p)) continue;
      var k = cam.foco / p[2];
      if (it.t === 0) {                                                  // árvore
        var th = o.h * k, cw = o.l * k;
        if (p[0] < -cw * 2 || p[0] > cam.w + cw * 2) continue;
        ctx.fillStyle = '#6b4a2b'; ctx.fillRect(p[0] - cw * 0.12, p[1] - th * 0.45, cw * 0.24, th * 0.45);
        var vv = 0.8 + 0.2 * o.t;
        ctx.fillStyle = 'rgb(' + Math.round(40 * vv) + ',' + Math.round(110 * vv) + ',' + Math.round(48 * vv) + ')';
        ctx.beginPath(); ctx.ellipse(p[0], p[1] - th * 0.68, cw * 0.9, th * 0.36, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.ellipse(p[0] - cw * 0.25, p[1] - th * 0.78, cw * 0.45, th * 0.18, 0, 0, 6.283); ctx.fill();
      } else if (it.t === 1) {                                           // casa
        var wd = o.w * k, ht = o.h * k;
        if (p[0] < -wd || p[0] > cam.w + wd) continue;
        ctx.fillStyle = o.cor; ctx.fillRect(p[0] - wd / 2, p[1] - ht, wd, ht);
        ctx.fillStyle = o.tel; ctx.beginPath(); ctx.moveTo(p[0] - wd * 0.58, p[1] - ht); ctx.lineTo(p[0], p[1] - ht - ht * 0.5); ctx.lineTo(p[0] + wd * 0.58, p[1] - ht); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(40,60,90,0.55)'; ctx.fillRect(p[0] - wd * 0.28, p[1] - ht * 0.62, wd * 0.18, ht * 0.28); ctx.fillRect(p[0] + wd * 0.1, p[1] - ht * 0.62, wd * 0.18, ht * 0.28);
      } else {                                                           // bandeirola (mostra o vento)
        var hh = 2.4 * k, tt = this.t;
        ctx.strokeStyle = '#7a6a55'; ctx.lineWidth = Math.max(1, 0.05 * k); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - hh); ctx.stroke();
        var fw = Math.sin(tt * 6 + o.ph) * 0.05 + 0.25, vx = vento ? vento.dx : 0, vz = vento ? vento.dz : 1;
        var tx = cam.r[0] * vx + cam.r[2] * vz;                         // componente do vento na tela
        var dirx = Math.max(-1, Math.min(1, tx)) * 0.9 * k * (0.8 + fw);
        ctx.fillStyle = o.cor; ctx.beginPath(); ctx.moveTo(p[0], p[1] - hh); ctx.lineTo(p[0] + dirx, p[1] - hh + 0.18 * k + Math.sin(tt * 7 + o.ph) * 0.05 * k); ctx.lineTo(p[0], p[1] - hh + 0.4 * k); ctx.closePath(); ctx.fill();
      }
    }
  };

  /* ───── linhas ───── */
  Cena.prototype.linha = function (ctx, cam, l, opt) {
    opt = opt || {};
    var n = l.n; if (n < 2) return;
    var a = this.tmp, b = this.tmp2, cor = l.pote.cor, esp = (opt.espessura || this.espessura);
    var wpx = Math.max(1.1, l.d * 1000 * 1.0) * esp;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // sombra no chão
    if (!opt.semSombra) {
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1;
      for (var i = 0; i < n - 1; i += 2) {
        var j = Math.min(n - 1, i + 2);
        if (l.Y[i] > 0.05 || l.Y[j] > 0.05) this.linhaMundo(ctx, cam, l.X[i], 0.01, l.Z[i], l.X[j], 0.01, l.Z[j]);
      }
    }
    // contorno + linha
    var passes = opt.sobSol === false ? 1 : 2;
    for (var pass = 0; pass < passes; pass++) {
      ctx.strokeStyle = pass === 0 ? 'rgba(10,20,40,0.55)' : cor;
      ctx.lineWidth = pass === 0 ? wpx + 1.2 : wpx;
      ctx.beginPath(); var up = true;
      for (var k = 0; k < n; k++) {
        if (cam.projetar(l.X[k], l.Y[k], l.Z[k], a)) { if (up) { ctx.moveTo(a[0], a[1]); up = false; } else ctx.lineTo(a[0], a[1]); } else up = true;
      }
      ctx.stroke();
    }
    // trechos gastos, quentes e sem cobertura
    for (var q = 0; q < n - 1; q++) {
      var ig = l.integ[q], cal = l.calor[q];
      var tmax = P.Ajustes ? (P.Ajustes.TEMP_BASE + l.pote.capTerm * P.Ajustes.TEMP_POR_PONTO) : 300;
      if (ig < 0.85 || cal > tmax * 0.35) {
        var mx = (l.X[q] + l.X[q + 1]) * 0.5, my = (l.Y[q] + l.Y[q + 1]) * 0.5, mz = (l.Z[q] + l.Z[q + 1]) * 0.5;
        if (!cam.projetar(mx, my, mz, b)) continue;
        var rr = Math.max(2, Math.min(14, 0.12 * cam.foco / b[2] * (opt.marca || 1)));
        var desg = Math.max(0, Math.min(1, (0.85 - ig) / 0.8)), quente = Math.max(0, Math.min(1, cal / tmax));
        ctx.fillStyle = quente > desg ? 'rgba(255,' + Math.round(180 - 120 * quente) + ',40,' + (0.35 + 0.5 * quente) + ')' : 'rgba(255,40,40,' + (0.3 + 0.6 * desg) + ')';
        ctx.beginPath(); ctx.arc(b[0], b[1], rr, 0, 6.283); ctx.fill();
      }
    }
  };

  /* faíscas nos pontos de contato */
  Cena.prototype.contatos = function (ctx, cam, mundo, dt) {
    var cand = mundo.cand, a = this.tmp;
    for (var i = 0; i < cand.length; i++) {
      var c = cand[i];
      if (!c.ativo || c.N < 0.3 || c.s < 0.4) continue;
      var A = c.a, s = c.cs, ii = c.i;
      if (ii + 1 >= A.n) continue;
      var x = A.X[ii] + (A.X[ii + 1] - A.X[ii]) * s, y = A.Y[ii] + (A.Y[ii + 1] - A.Y[ii]) * s, z = A.Z[ii] + (A.Z[ii + 1] - A.Z[ii]) * s;
      var q = Math.min(3, Math.floor(c.N * c.s * 0.25) + 1);
      for (var k = 0; k < q; k++) this.faiscas.push({ x: x, y: y, z: z, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2.5, vz: (Math.random() - 0.5) * 3, t: 0.35 + Math.random() * 0.3 });
    }
    if (this.faiscas.length > 400) this.faiscas.splice(0, this.faiscas.length - 400);
    for (var f = this.faiscas.length - 1; f >= 0; f--) {
      var p = this.faiscas[f];
      p.t -= dt; if (p.t <= 0) { this.faiscas.splice(f, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 9 * dt;
      if (!cam.projetar(p.x, p.y, p.z, a)) continue;
      var al = Math.min(1, p.t * 3), r = Math.max(1, 0.03 * cam.foco / a[2]);
      ctx.fillStyle = 'rgba(255,' + Math.round(200 + 55 * al) + ',90,' + al + ')';
      ctx.beginPath(); ctx.arc(a[0], a[1], r, 0, 6.283); ctx.fill();
    }
  };

  /* ───── pipa ───── */
  Cena.prototype.pipa = function (ctx, cam, pipa, id, vento, dt, esc) {
    esc = esc || 2.6;                                   // a pipa é desenhada maior para dar para ver a 80 m (só visual)
    var d = pipa.def, R = pipa.R, tmp = [0, 0, 0], pts = {};
    function W(l) { l = [l[0] * esc, l[1] * esc, l[2] * esc]; return [pipa.p[0] + R[0] * l[0] + R[1] * l[1] + R[2] * l[2], pipa.p[1] + R[3] * l[0] + R[4] * l[1] + R[5] * l[2], pipa.p[2] + R[6] * l[0] + R[7] * l[1] + R[8] * l[2]]; }
    var topo = W(d.topo), base = W(d.base), pe = W(d.pontaE), pd = W(d.pontaD), cen = W([0, 0.053, 0.02]);
    // rabiola (fita) simulada só para o desenho
    var rb = this.rabiolas[id];
    var ancora = W([0, d.base[1], -0.02]);
    if (!rb) { rb = this.rabiolas[id] = []; for (var i = 0; i < 12; i++) rb.push([ancora[0], ancora[1] - i * 0.14 * esc, ancora[2]]); }
    rb[0] = ancora;
    var wx = vento ? vento.dx : 0, wz = vento ? vento.dz : 1, vs = vento ? vento.vel : 5;
    for (var k = 1; k < rb.length; k++) {
      var q = rb[k];
      q[0] += (wx * vs * 0.1 + (Math.sin(this.t * 5 + k) * 0.25)) * dt - (pipa.v[0] - 0) * dt * 0.05;
      q[1] -= 1.2 * dt; q[2] += (wz * vs * 0.1 + Math.cos(this.t * 4.3 + k * 1.3) * 0.25) * dt;
      var p0 = rb[k - 1], dx = q[0] - p0[0], dy = q[1] - p0[1], dz = q[2] - p0[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, seg = 0.14 * esc;
      q[0] = p0[0] + dx / L * seg; q[1] = p0[1] + dy / L * seg; q[2] = p0[2] + dz / L * seg;
    }
    var a = this.tmp, b = this.tmp2;
    if (cam.projetar(base[0], base[1], base[2], a)) {
      ctx.strokeStyle = d.cores[0]; ctx.lineWidth = Math.max(1.5, 0.03 * esc * cam.foco / a[2]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]);
      for (var m = 0; m < rb.length; m++) if (cam.projetar(rb[m][0], rb[m][1], rb[m][2], b)) ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    // faces: o lado da frente é o +z do corpo; se a câmera enxerga o verso, escurece
    var nrm = [R[2], R[5], R[8]];
    var vis = (cam.pos[0] - pipa.p[0]) * nrm[0] + (cam.pos[1] - pipa.p[1]) * nrm[1] + (cam.pos[2] - pipa.p[2]) * nrm[2] > 0;
    var tris = [[topo, pd, cen, d.cores[0]], [pd, base, cen, d.cores[1]], [base, pe, cen, d.cores[2]], [pe, topo, cen, d.cores[3]]];
    var pa = [0, 0, 0], pb = [0, 0, 0], pc = [0, 0, 0];
    for (var t = 0; t < 4; t++) {
      var T = tris[t];
      if (!cam.projetar(T[0][0], T[0][1], T[0][2], pa) || !cam.projetar(T[1][0], T[1][1], T[1][2], pb) || !cam.projetar(T[2][0], T[2][1], T[2][2], pc)) continue;
      ctx.fillStyle = T[3]; ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.lineTo(pc[0], pc[1]); ctx.closePath(); ctx.fill();
      if (!vis) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill(); }
    }
    // varetas
    ctx.strokeStyle = 'rgba(40,30,20,0.85)'; ctx.lineWidth = 1;
    if (cam.projetar(topo[0], topo[1], topo[2], pa) && cam.projetar(base[0], base[1], base[2], pb)) { ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke(); }
    if (cam.projetar(pe[0], pe[1], pe[2], pa) && cam.projetar(pd[0], pd[1], pd[2], pb)) { ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
    if (cam.projetar(topo[0], topo[1], topo[2], pa)) { var pe2 = [0, 0, 0], pd2 = [0, 0, 0], ba = [0, 0, 0];
      if (cam.projetar(pe[0], pe[1], pe[2], pe2) && cam.projetar(pd[0], pd[1], pd[2], pd2) && cam.projetar(base[0], base[1], base[2], ba)) {
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pd2[0], pd2[1]); ctx.lineTo(ba[0], ba[1]); ctx.lineTo(pe2[0], pe2[1]); ctx.closePath(); ctx.stroke(); } }
    // marcador na tela se estiver longe: círculo ao redor
    if (cam.projetar(pipa.p[0], pipa.p[1], pipa.p[2], a)) pipa._tela = [a[0], a[1], a[2]]; else pipa._tela = null;
  };

  /* ───── quadro completo ───── */
  Cena.prototype.desenhar = function (ctx, cam, mundo, o) {
    o = o || {};
    this.t += o.dt || 0;
    var hor = this.ceu(ctx, cam);
    this.nuvens(ctx, cam);
    this.montanhas(ctx, cam, hor);
    this.chao(ctx, cam, hor);
    this.cenario(ctx, cam, mundo ? mundo.vento : null);
    if (!mundo) return;
    // objetos com profundidade: ordena por distância à câmera
    var itens = [], i;
    for (i = 0; i < mundo.linhas.length; i++) { var l = mundo.linhas[i], mid = l.n >> 1; itens.push({ d: Math.pow(l.X[mid] - cam.pos[0], 2) + Math.pow(l.Y[mid] - cam.pos[1], 2) + Math.pow(l.Z[mid] - cam.pos[2], 2), l: l }); }
    for (i = 0; i < mundo.combatentes.length; i++) { var c = mundo.combatentes[i]; itens.push({ d: Math.pow(c.pipa.p[0] - cam.pos[0], 2) + Math.pow(c.pipa.p[1] - cam.pos[1], 2) + Math.pow(c.pipa.p[2] - cam.pos[2], 2), c: c }); }
    itens.sort(function (a, b) { return b.d - a.d; });
    for (i = 0; i < itens.length; i++) {
      if (itens[i].l) this.linha(ctx, cam, itens[i].l, o);
      else if (!o.semPipas) this.pipa(ctx, cam, itens[i].c.pipa, itens[i].c.id, mundo.vento, o.dt || 0, o.escalaPipa);
    }
    this.contatos(ctx, cam, mundo, o.dt || 0);
  };

  P.Camera = Camera;
  P.Cena = Cena;
})();
