/* PIPA · pessoa em 3D (Canvas 2D, sem bibliotecas): esqueleto simples com cintura, pernas e braços
   resolvidos por cinemática inversa de dois ossos, ciclo de caminhada/corrida, cabeça que olha para a pipa,
   pote de linha na mão esquerda e mão direita guiando a linha. Serve para o robô, para os figurantes e
   para o jogador (em primeira pessoa só os braços e o pote; em terceira pessoa o corpo todo). */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};
  var H = P.Humano = {};
  var NEAR = 0.12;

  var cacheCor = {};
  function mod(hex, f) {                       // escurece (f<1) ou clareia (f>1) uma cor #rrggbb
    var k = hex + f, c = cacheCor[k]; if (c) return c;
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f > 1) { var t = f - 1; r += (255 - r) * t; g += (255 - g) * t; b += (255 - b) * t; } else { r *= f; g *= f; b *= f; }
    return (cacheCor[k] = 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')');
  }

  H.mod = mod;

  /* cinemática inversa de dois ossos: devolve joelho/cotovelo (mid) e a ponta alcançada (end) */
  function ik(A, B, l1, l2, pole, mid, end) {
    var dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2];
    var L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, d = Math.min(L, l1 + l2 - 0.003);
    var ux = dx / L, uy = dy / L, uz = dz / L;
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    var pd = pole[0] * ux + pole[1] * uy + pole[2] * uz;
    var px = pole[0] - ux * pd, py = pole[1] - uy * pd, pz = pole[2] - uz * pd, pl = Math.sqrt(px * px + py * py + pz * pz) || 1;
    mid[0] = A[0] + ux * a + px / pl * h; mid[1] = A[1] + uy * a + py / pl * h; mid[2] = A[2] + uz * a + pz / pl * h;
    end[0] = A[0] + ux * d; end[1] = A[1] + uy * d; end[2] = A[2] + uz * d;
  }

  var cor0camisa = null;
  var C = [0, 0, 0], C2 = [0, 0, 0], S1 = [0, 0, 0], S2 = [0, 0, 0];

  /* est: { x, z, yaw, pitch, fase, vx, vz, olho:[x,y,z], maoD:[..], maoE:[..], puxa (0..1), cor:{...}, corLinha }
     opt: { soBracos, sol:[x,y,z] } */
  H.desenhar = function (ctx, cam, est, opt) {
    opt = opt || {};
    var cor = est.cor || H.CORES[0]; cor0camisa = cor.camisa;
    var cy = Math.cos(est.yaw), sy = Math.sin(est.yaw), cp = Math.cos(est.pitch), sp = Math.sin(est.pitch);
    var f = [sy, 0, cy], r = [cy, 0, -sy], fd = [sy * cp, sp, cy * cp];
    var olho = est.olho;
    // cabeça, pescoço, ombros e cintura a partir do olho (assim o corpo acompanha a câmera)
    var cab = [olho[0] - f[0] * 0.05, olho[1] - 0.06, olho[2] - f[2] * 0.05];
    var pesc = [cab[0] - f[0] * 0.02, cab[1] - 0.16, cab[2] - f[2] * 0.02];
    var omb = [pesc[0], pesc[1] - 0.05, pesc[2]];
    var tilt = 0.06 + 0.1 * (est.puxa || 0);
    var cint = [pesc[0] + f[0] * tilt, pesc[1] - 0.56, pesc[2] + f[2] * tilt];
    var sL = [omb[0] - r[0] * 0.19, omb[1], omb[2] - r[2] * 0.19], sR = [omb[0] + r[0] * 0.19, omb[1], omb[2] + r[2] * 0.19];
    var partes = [];
    function cap(a, b, ra, col, ext, rb) { partes.push({ k: 0, a: [a[0], a[1], a[2]], b: [b[0], b[1], b[2]], r: ra, r2: rb || ra, c: col, ext: ext }); }
    function esfera(c, ra, col, tipo) { partes.push({ k: 1, a: [c[0], c[1], c[2]], r: ra, c: col, tipo: tipo || 0 }); }

    // manga comprida até o pulso, punho de pele
    function braco(ombro, cotovelo, punho, cr, lado) {
      var dx = punho[0] - cotovelo[0], dy = punho[1] - cotovelo[1], dz = punho[2] - cotovelo[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      var pul = [punho[0] - dx / l * 0.075, punho[1] - dy / l * 0.075, punho[2] - dz / l * 0.075];
      var mid = [ombro[0] + (cotovelo[0] - ombro[0]) * 0.46, ombro[1] + (cotovelo[1] - ombro[1]) * 0.46, ombro[2] + (cotovelo[2] - ombro[2]) * 0.46];
      cap(ombro, mid, 0.056, cr.camisa, 0, 0.049);                         // manga curta (camiseta)
      cap(mid, cotovelo, 0.040, cr.pele, 0, 0.034);                         // braço de pele
      cap(cotovelo, pul, 0.034, cr.pele, 0, 0.026);
      cap(pul, punho, 0.026, mod(cr.pele, 0.96), 0, 0.024);
      mao(cotovelo, punho, cr, lado);
    }
    // mão com palma, quatro dedos curvados em volta da linha/pote e polegar; pele com sombra nas juntas
    function mao(cotovelo, punho, cr, lado) {
      var ux = punho[0] - cotovelo[0], uy = punho[1] - cotovelo[1], uz = punho[2] - cotovelo[2], ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
      ux /= ul; uy /= ul; uz /= ul;
      var sx = uz, sz = -ux, sl = Math.sqrt(sx * sx + sz * sz) || 1; sx /= sl; sz /= sl;            // lado (horizontal, perpendicular ao antebraço)
      var nx = uy * sz, ny = uz * sx - ux * sz, nz = -uy * sx;                                          // normal da palma = u × lado
      if (ny > 0) { nx = -nx; ny = -ny; nz = -nz; }                                                      // dedos curvam para baixo
      var pe = [punho[0] + ux * 0.075, punho[1] + uy * 0.075, punho[2] + uz * 0.075];
      cap(punho, pe, 0.036, cr.pele);
      var k, off = [-0.027, -0.009, 0.009, 0.027], comp = [0.034, 0.040, 0.037, 0.03];
      for (k = 0; k < 4; k++) {
        var o = off[k] * lado, b0 = [pe[0] + sx * o, pe[1], pe[2] + sz * o];
        var b1 = [b0[0] + ux * comp[k] + nx * 0.014, b0[1] + uy * comp[k] + ny * 0.014, b0[2] + uz * comp[k] + nz * 0.014];
        var b2 = [b1[0] + ux * 0.012 + nx * comp[k] * 0.75, b1[1] + uy * 0.012 + ny * comp[k] * 0.75, b1[2] + uz * 0.012 + nz * comp[k] * 0.75];
        cap(b0, b1, 0.0125, cr.pele, 0, 0.0108); cap(b1, b2, 0.0108, mod(cr.pele, 0.93), 0, 0.0082); cap(b2, [b2[0] + ux * 0.004, b2[1] + uy * 0.004, b2[2] + uz * 0.004], 0.0078, mod(cr.pele, 1.12));
      }
      var t0 = [punho[0] + ux * 0.03 - sx * 0.032 * lado, punho[1] + uy * 0.03, punho[2] + uz * 0.03 - sz * 0.032 * lado];
      var t1 = [t0[0] + ux * 0.04 - sx * 0.012 * lado + nx * 0.012, t0[1] + uy * 0.04 + ny * 0.012, t0[2] + uz * 0.04 - sz * 0.012 * lado + nz * 0.012];
      var t2 = [t1[0] + ux * 0.028 + sx * 0.012 * lado + nx * 0.016, t1[1] + uy * 0.028 + ny * 0.016, t1[2] + uz * 0.028 + sz * 0.012 * lado + nz * 0.016];
      cap(t0, t1, 0.014, cr.pele); cap(t1, t2, 0.012, cr.pele);
    }
    // ───── braços ─────
    var cot = [0, 0, 0], maoR = [0, 0, 0];
    ik(sR, est.maoD, 0.30, 0.29, [r[0] * 0.5, -0.9, r[2] * 0.5], cot, maoR);
    braco(sR, cot, maoR, cor, 1);
    var maoDes = [maoR[0], maoR[1], maoR[2]];
    var cot2 = [0, 0, 0], mao2 = [0, 0, 0];
    ik(sL, est.maoE, 0.30, 0.29, [-r[0] * 0.5, -0.9, -r[2] * 0.5], cot2, mao2);
    braco(sL, cot2, mao2, cor, -1);
    // pote de linha na mão esquerda (eixo = direita do corpo)
    var ce = [mao2[0] + f[0] * 0.025, mao2[1] + 0.012, mao2[2] + f[2] * 0.025];
    var e1 = [ce[0] - r[0] * 0.05, ce[1], ce[2] - r[2] * 0.05], e2 = [ce[0] + r[0] * 0.05, ce[1], ce[2] + r[2] * 0.05];
    if (est.semPote) { /* mãos vazias */ }
    else if (est.pote && P.Pote3D && P.Pote3D.disponivel()) partes.push({ k: 4, a: [ce[0], ce[1] + 0.085, ce[2]], r: 0.20, pote: est.pote, carr: est.carr || 0, zoff: 0.06 });
    else {
      cap(e1, e2, 0.062, est.corLinha || '#ff8a3d', 1);
      cap([ce[0] - r[0] * 0.062, ce[1], ce[2] - r[2] * 0.062], [ce[0] - r[0] * 0.062, ce[1], ce[2] - r[2] * 0.062], 0.078, '#8a5a3a', 1);
      cap([ce[0] + r[0] * 0.062, ce[1], ce[2] + r[2] * 0.062], [ce[0] + r[0] * 0.062, ce[1], ce[2] + r[2] * 0.062], 0.078, '#8a5a3a', 1);
    }

    if (!opt.soBracos) {
      // ───── pernas ─────
      var vel = Math.sqrt(est.vx * est.vx + est.vz * est.vz), dxv = vel > 0.05 ? est.vx / vel : 0, dzv = vel > 0.05 ? est.vz / vel : 0;
      var amp = Math.min(0.55, 0.10 + 0.075 * vel) * Math.min(1, vel / 0.7), alt = (0.04 + 0.035 * Math.min(vel, 6)) * Math.min(1, vel / 0.9);
      for (var i = 0; i < 2; i++) {
        var lado = i ? 1 : -1, ph = est.fase + (i ? Math.PI : 0);
        var quadril = [cint[0] + r[0] * 0.09 * lado, cint[1] - 0.03, cint[2] + r[2] * 0.09 * lado];
        var fx = est.x + r[0] * 0.10 * lado + dxv * Math.sin(ph) * amp, fz = est.z + r[2] * 0.10 * lado + dzv * Math.sin(ph) * amp;
        var fy = P.Terreno.altura(fx, fz) + Math.max(0, Math.cos(ph)) * alt;
        var torn = [fx, fy + 0.075, fz], joe = [0, 0, 0], tn = [0, 0, 0];
        ik(quadril, torn, 0.45, 0.44, [f[0], 0.15, f[2]], joe, tn);
        var coxa = [quadril[0] + (joe[0] - quadril[0]) * 0.72, quadril[1] + (joe[1] - quadril[1]) * 0.72, quadril[2] + (joe[2] - quadril[2]) * 0.72];
        cap(quadril, coxa, 0.086, cor.bermuda, 0, 0.074); cap(coxa, joe, 0.068, cor.pele, 0, 0.052); cap(joe, tn, 0.052, cor.pele, 0, 0.036);
        cap([tn[0] - f[0] * 0.02, tn[1] - 0.02, tn[2] - f[2] * 0.02], [tn[0] + f[0] * 0.12, tn[1] - 0.045, tn[2] + f[2] * 0.12], 0.050, cor.tenis, 0, 0.046); cap([tn[0] - f[0] * 0.02, tn[1] - 0.045, tn[2] - f[2] * 0.02], [tn[0] + f[0] * 0.13, tn[1] - 0.06, tn[2] + f[2] * 0.13], 0.024, '#d8d8d8');
      }
      partes.push({ k: 6, a: [(sL[0] + sR[0]) / 2, (sL[1] + sR[1]) / 2, (sL[2] + sR[2]) / 2], sL: sL, sR: sR, cint: cint, r: r, c: cor.camisa, pele: cor.pele });
      cap([cint[0], cint[1] + 0.03, cint[2]], [cint[0], cint[1] - 0.10, cint[2]], 0.155, cor.bermuda, 0, 0.17);
      cap(pesc, [cab[0], cab[1] - 0.05, cab[2]], 0.050, cor.pele, 0, 0.044);
      partes.push({ k: 2, a: cab, fd: fd, r: 0.105, c: cor.pele, cab: cor.cabelo, bone: cor.bone });
    } else {
      // em primeira pessoa mostra só um pedaço do ombro para os braços não "flutuarem"
      cap(sR, [sR[0] - r[0] * 0.05, sR[1] - 0.02, sR[2] - r[2] * 0.05], 0.06, cor.camisa);
    }
    // fio saindo do pote até a mão que guia
    if (!est.semPote) partes.push({ k: 3, a: [ce[0], ce[1] + 0.17, ce[2]], b: maoDes, c: est.corLinha || '#ff8a3d', carr: est.carr || 0 });

    // ordena do mais distante para o mais perto e desenha
    var i2, p, z;
    for (i2 = 0; i2 < partes.length; i2++) {
      p = partes[i2];
      if (p.k === 6) { cam.cam(p.a[0], p.a[1] - 0.2, p.a[2], C); p.z = C[2]; continue; }
      var mx = p.b ? (p.a[0] + p.b[0]) * 0.5 : p.a[0], my = p.b ? (p.a[1] + p.b[1]) * 0.5 : p.a[1], mz = p.b ? (p.a[2] + p.b[2]) * 0.5 : p.a[2];
      cam.cam(mx, my, mz, C); p.z = C[2] + (p.zoff || 0);
    }
    partes.sort(function (u, v) { return v.z - u.z; });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (i2 = 0; i2 < partes.length; i2++) {
      p = partes[i2];
      if (p.z < -1) continue;
      if (p.k === 0 || p.k === 3) {
        cam.cam(p.a[0], p.a[1], p.a[2], C); cam.cam(p.b[0], p.b[1], p.b[2], C2);
        if (C[2] < NEAR && C2[2] < NEAR) continue;
        // recorta no plano próximo (braços perto da câmera continuam aparecendo)
        if (C[2] < NEAR) { var tc = (NEAR - C[2]) / (C2[2] - C[2]); C[0] += (C2[0] - C[0]) * tc; C[1] += (C2[1] - C[1]) * tc; C[2] = NEAR; }
        else if (C2[2] < NEAR) { var td = (NEAR - C2[2]) / (C[2] - C2[2]); C2[0] += (C[0] - C2[0]) * td; C2[1] += (C[1] - C2[1]) * td; C2[2] = NEAR; }
        cam.tela(C, S1); cam.tela(C2, S2);
        if (p.k === 3) {      // fio entre o pote e a mão: grosso, com barriga (curva) e brilho que corre quando a linha é solta/recolhida
          var zz = Math.max(NEAR, (C[2] + C2[2]) * 0.5), lw = Math.max(1.6, Math.min(3.2, 0.005 * cam.foco / zz)), sag = 0.10 * lw * 8 + Math.abs(p.carr || 0) * 3;
          var mxs = (S1[0] + S2[0]) / 2, mys = (S1[1] + S2[1]) / 2 + sag;
          ctx.strokeStyle = 'rgba(8,18,36,0.7)'; ctx.lineWidth = lw + 2; ctx.beginPath(); ctx.moveTo(S1[0], S1[1]); ctx.quadraticCurveTo(mxs, mys, S2[0], S2[1]); ctx.stroke();
          ctx.strokeStyle = p.c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(S1[0], S1[1]); ctx.quadraticCurveTo(mxs, mys, S2[0], S2[1]); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(1, lw * 0.3);
          var fl = (G.performance.now() / 1000) * (p.carr || 0) * 0.9;
          ctx.setLineDash([lw * 3, lw * 5]); ctx.lineDashOffset = -fl * lw * 8; ctx.beginPath(); ctx.moveTo(S1[0], S1[1]); ctx.quadraticCurveTo(mxs, mys, S2[0], S2[1]); ctx.stroke(); ctx.setLineDash([]);
          continue;
        }
        var r1 = Math.max(0.8, p.r * cam.foco / Math.max(NEAR, C[2])), r2 = Math.max(0.8, p.r2 * cam.foco / Math.max(NEAR, C2[2]));
        var dx = S2[0] - S1[0], dy = S2[1] - S1[1], dl = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / dl, ny = dx / dl;
        if (nx + ny > 0) { nx = -nx; ny = -ny; }                                   // lado 0 = lado iluminado (cima/esquerda)
        var mx2 = (S1[0] + S2[0]) / 2, my2 = (S1[1] + S2[1]) / 2, rm = (r1 + r2) / 2;
        var gr = ctx.createLinearGradient(mx2 + nx * rm, my2 + ny * rm, mx2 - nx * rm, my2 - ny * rm);
        gr.addColorStop(0, mod(p.c, 0.82)); gr.addColorStop(0.22, mod(p.c, 1.22)); gr.addColorStop(0.55, p.c); gr.addColorStop(0.85, mod(p.c, 0.62)); gr.addColorStop(1, mod(p.c, 0.48));
        ctx.fillStyle = gr; ctx.strokeStyle = mod(p.c, 0.4); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(S1[0], S1[1], r1, 0, 6.283); ctx.fill();
        ctx.beginPath(); ctx.arc(S2[0], S2[1], r2, 0, 6.283); ctx.fill();
        ctx.beginPath(); ctx.moveTo(S1[0] + nx * r1, S1[1] + ny * r1); ctx.lineTo(S2[0] + nx * r2, S2[1] + ny * r2); ctx.lineTo(S2[0] - nx * r2, S2[1] - ny * r2); ctx.lineTo(S1[0] - nx * r1, S1[1] - ny * r1); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(S1[0] + nx * r1, S1[1] + ny * r1); ctx.lineTo(S2[0] + nx * r2, S2[1] + ny * r2); ctx.moveTo(S1[0] - nx * r1, S1[1] - ny * r1); ctx.lineTo(S2[0] - nx * r2, S2[1] - ny * r2); ctx.stroke();
      } else if (p.k === 6) {   // tronco: peito largo afinando até a cintura, com gola e dobras
        var q1 = [0, 0, 0], q2 = [0, 0, 0], q3 = [0, 0, 0], q4 = [0, 0, 0], a1 = [0, 0, 0], a2 = [0, 0, 0], a3 = [0, 0, 0], a4 = [0, 0, 0];
        var rr0 = p.r, cw = [p.cint[0] - rr0[0] * 0.15, p.cint[1], p.cint[2] - rr0[2] * 0.15], cw2 = [p.cint[0] + rr0[0] * 0.15, p.cint[1], p.cint[2] + rr0[2] * 0.15];
        cam.cam(p.sL[0], p.sL[1] + 0.02, p.sL[2], q1); cam.cam(p.sR[0], p.sR[1] + 0.02, p.sR[2], q2); cam.cam(cw2[0], cw2[1], cw2[2], q3); cam.cam(cw[0], cw[1], cw[2], q4);
        if (q1[2] < NEAR || q2[2] < NEAR || q3[2] < NEAR || q4[2] < NEAR) continue;
        cam.tela(q1, a1); cam.tela(q2, a2); cam.tela(q3, a3); cam.tela(q4, a4);
        var tg = ctx.createLinearGradient(Math.min(a1[0], a2[0]), 0, Math.max(a1[0], a2[0]), 0);
        tg.addColorStop(0, mod(p.c, 1.12)); tg.addColorStop(0.5, p.c); tg.addColorStop(1, mod(p.c, 0.6));
        ctx.fillStyle = tg; ctx.strokeStyle = mod(p.c, 0.4); ctx.lineWidth = 1;
        var bomb = Math.abs(a2[0] - a1[0]) * 0.06;
        ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.quadraticCurveTo((a1[0] + a4[0]) / 2 - bomb, (a1[1] + a4[1]) / 2, a4[0], a4[1]); ctx.lineTo(a3[0], a3[1]);
        ctx.quadraticCurveTo((a2[0] + a3[0]) / 2 + bomb, (a2[1] + a3[1]) / 2, a2[0], a2[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 1;                         // dobras da camiseta
        for (var df = 1; df < 5; df++) { var tt = df / 5, fx3 = a4[0] + (a3[0] - a4[0]) * tt, fy3 = a4[1] + (a3[1] - a4[1]) * tt; ctx.beginPath(); ctx.moveTo(fx3, fy3); ctx.quadraticCurveTo(fx3 + (tt - 0.5) * 6, fy3 - Math.abs(a3[0] - a4[0]) * 0.18, a1[0] + (a2[0] - a1[0]) * tt, a1[1] + (a2[1] - a1[1]) * tt + 2); ctx.stroke(); }
        ctx.fillStyle = mod(p.pele, 0.85); ctx.beginPath(); ctx.ellipse((a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2 - 2, Math.abs(a2[0] - a1[0]) * 0.16, Math.abs(a2[0] - a1[0]) * 0.07, 0, 0, Math.PI); ctx.fill();   // gola
      } else if (p.k === 4) {   // o pote escolhido, em 3D (sprite renderizado pelo WebGL), girando um pouco quando a linha corre
        cam.cam(p.a[0], p.a[1], p.a[2], C); if (C[2] < NEAR) continue; cam.tela(C, S1);
        var im = H.sprite(p.pote);
        if (im && im.complete && im.naturalWidth) {
          var sz = p.r * 2 * cam.foco / C[2], vib = Math.sin(G.performance.now() / 45) * Math.min(1, Math.abs(p.carr) / 5) * sz * 0.012;
          ctx.drawImage(im, S1[0] - sz / 2 + vib, S1[1] - sz * 0.56, sz, sz);
        }
      } else {
        cam.cam(p.a[0], p.a[1], p.a[2], C);
        if (C[2] < NEAR) continue;
        cam.tela(C, S1);
        var rr = Math.max(1.2, p.r * cam.foco / C[2]);
        if (p.k === 1) {
          ctx.fillStyle = mod(p.c, 0.5); ctx.beginPath(); ctx.arc(S1[0], S1[1], rr + 1.1, 0, 6.283); ctx.fill();
          ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(S1[0], S1[1], rr, 0, 6.283); ctx.fill();
        } else {
          H.cabeca(ctx, cam, p, S1, rr, C);
        }
      }
    }
  };

  var sprites = {};
  H.sprite = function (pote) {
    var im = sprites[pote.id]; if (im) return im;
    var u = P.Pote3D.miniatura(pote, 256, true); if (!u) return null;
    im = new Image(); im.src = u; sprites[pote.id] = im; return im;
  };

  /* cabeça: oval com sombreamento, orelhas, cabelo volumoso com brilho, sobrancelhas, olhos, nariz e boca; de costas mostra só cabelo/boné */
  H.cabeca = function (ctx, cam, p, s, rr, c) {
    var tx = cam.pos[0] - p.a[0], ty = cam.pos[1] - p.a[1], tz = cam.pos[2] - p.a[2], tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
    var frente = (p.fd[0] * tx + p.fd[1] * ty + p.fd[2] * tz) / tl;        // 1 = rosto virado para a câmera
    var ang = Math.atan2(p.fd[0], p.fd[2]), lado = Math.sin(Math.atan2(tx, tz) - ang);   // para que lado a cabeça aparece girada
    var rx = rr * 0.84, ry = rr * 1.08, cx = s[0], cy = s[1];
    // orelhas
    ctx.fillStyle = mod(p.c, 0.9);
    ctx.beginPath(); ctx.ellipse(cx - rx * 0.97, cy + ry * 0.05, rx * 0.14, ry * 0.2, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + rx * 0.97, cy + ry * 0.05, rx * 0.14, ry * 0.2, 0, 0, 6.283); ctx.fill();
    // rosto/cabeça com luz de cima-esquerda
    var g = ctx.createRadialGradient(cx - rx * 0.35, cy - ry * 0.4, rx * 0.1, cx, cy, ry * 1.1);
    g.addColorStop(0, mod(p.c, 1.18)); g.addColorStop(0.55, p.c); g.addColorStop(1, mod(p.c, 0.58));
    ctx.fillStyle = g; ctx.strokeStyle = mod(p.c, 0.4); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 6.283); ctx.fill(); ctx.stroke();
    var big = rr > 7;
    if (frente > 0.25) {
      var ox = lado * rx * 0.28 * (1 - frente * 0.5);            // leve giro do rosto
      // cabelo: franja e laterais
      ctx.fillStyle = p.cab;
      ctx.beginPath(); ctx.moveTo(cx - rx * 1.04, cy + ry * 0.05); ctx.bezierCurveTo(cx - rx * 1.2, cy - ry * 1.15, cx + rx * 1.2, cy - ry * 1.15, cx + rx * 1.04, cy + ry * 0.05);
      ctx.bezierCurveTo(cx + rx * 0.95, cy - ry * 0.42, cx + rx * 0.4, cy - ry * 0.62, cx - rx * 0.05, cy - ry * 0.5); ctx.bezierCurveTo(cx - rx * 0.55, cy - ry * 0.56, cx - rx * 0.95, cy - ry * 0.4, cx - rx * 1.04, cy + ry * 0.05); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = Math.max(1, rr * 0.07); ctx.beginPath(); ctx.moveTo(cx - rx * 0.6, cy - ry * 0.75); ctx.quadraticCurveTo(cx - rx * 0.1, cy - ry * 0.98, cx + rx * 0.35, cy - ry * 0.82); ctx.stroke();
      if (frente > 0.35 && big) {
        var ex = rx * 0.4, ey = cy - ry * 0.02;
        ctx.strokeStyle = mod(p.cab, 1.2); ctx.lineWidth = Math.max(1, rr * 0.07);                 // sobrancelhas
        ctx.beginPath(); ctx.moveTo(cx - ex - rx * 0.2 + ox, ey - ry * 0.2); ctx.lineTo(cx - ex + rx * 0.2 + ox, ey - ry * 0.23); ctx.moveTo(cx + ex - rx * 0.2 + ox, ey - ry * 0.23); ctx.lineTo(cx + ex + rx * 0.2 + ox, ey - ry * 0.2); ctx.stroke();
        for (var k = -1; k <= 1; k += 2) {                                                        // olhos: branco, íris e brilho
          var exx = cx + k * ex + ox;
          ctx.fillStyle = '#f4efe8'; ctx.beginPath(); ctx.ellipse(exx, ey, rx * 0.17, ry * 0.085, 0, 0, 6.283); ctx.fill();
          ctx.fillStyle = '#3a2a1e'; ctx.beginPath(); ctx.arc(exx + ox * 0.3, ey, ry * 0.075, 0, 6.283); ctx.fill();
          ctx.fillStyle = '#0a0806'; ctx.beginPath(); ctx.arc(exx + ox * 0.3, ey, ry * 0.04, 0, 6.283); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(exx + ox * 0.3 - ry * 0.02, ey - ry * 0.025, ry * 0.014, 0, 6.283); ctx.fill();
        }
        ctx.strokeStyle = mod(p.c, 0.72); ctx.lineWidth = Math.max(1, rr * 0.06);                  // nariz e boca
        ctx.beginPath(); ctx.moveTo(cx + ox * 1.1, ey + ry * 0.08); ctx.lineTo(cx + ox * 1.4 - rx * 0.05, ey + ry * 0.36); ctx.lineTo(cx + ox * 1.1 + rx * 0.1, ey + ry * 0.38); ctx.stroke();
        ctx.strokeStyle = mod(p.c, 0.55); ctx.beginPath(); ctx.moveTo(cx - rx * 0.24 + ox, ey + ry * 0.62); ctx.quadraticCurveTo(cx + ox, ey + ry * 0.7, cx + rx * 0.24 + ox, ey + ry * 0.62); ctx.stroke();
      } else if (frente > 0.35) {
        ctx.fillStyle = '#1b1410'; for (var l = -1; l <= 1; l += 2) { ctx.beginPath(); ctx.arc(cx + l * rx * 0.4 + ox, cy, Math.max(0.8, rr * 0.07), 0, 6.283); ctx.fill(); }
      }
    } else {                                   // de costas / de lado: cabelo cobrindo a cabeça
      var gh = ctx.createRadialGradient(cx - rx * 0.35, cy - ry * 0.5, rx * 0.1, cx, cy, ry * 1.1);
      gh.addColorStop(0, mod(p.cab, 1.7)); gh.addColorStop(0.5, p.cab); gh.addColorStop(1, mod(p.cab, 0.55));
      ctx.fillStyle = gh; ctx.beginPath(); ctx.ellipse(cx, cy - ry * 0.06, rx * 1.05, ry * 1.04, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy - ry * 0.95); ctx.quadraticCurveTo(cx + rx * 0.2, cy, cx, cy + ry * 0.5); ctx.stroke();
    }
    if (p.bone) {
      var gb = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy); gb.addColorStop(0, mod(p.bone, 1.2)); gb.addColorStop(1, mod(p.bone, 0.6));
      ctx.fillStyle = gb; ctx.beginPath(); ctx.ellipse(cx, cy - ry * 0.18, rx * 1.1, ry * 0.88, 0, Math.PI, 0, false); ctx.closePath(); ctx.fill();
      if (frente > -0.1) { ctx.fillStyle = mod(p.bone, 0.62); ctx.beginPath(); ctx.ellipse(cx, cy - ry * 0.16, rx * 1.18, ry * 0.2, 0, 0, 6.283); ctx.fill(); }
    }
  };

  H.CORES = [
    { camisa: '#e8503a', bermuda: '#2b4a7a', pele: '#d9a074', cabelo: '#2a1b12', tenis: '#f2f2f2', bone: null },
    { camisa: '#2f9bd6', bermuda: '#3a3a44', pele: '#b9825a', cabelo: '#15110e', tenis: '#e8e8e8', bone: '#ffd23b' },
    { camisa: '#f2c230', bermuda: '#1f6a3a', pele: '#f0c9a4', cabelo: '#6b3d1c', tenis: '#222', bone: null },
    { camisa: '#7bbf4a', bermuda: '#8a5a3a', pele: '#8a5a3a', cabelo: '#0e0b09', tenis: '#fafafa', bone: '#e8503a' }
  ];
})();
