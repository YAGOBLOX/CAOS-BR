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
    function cap(a, b, ra, col, ext) { partes.push({ k: 0, a: [a[0], a[1], a[2]], b: [b[0], b[1], b[2]], r: ra, c: col, ext: ext }); }
    function esfera(c, ra, col, tipo) { partes.push({ k: 1, a: [c[0], c[1], c[2]], r: ra, c: col, tipo: tipo || 0 }); }

    // manga comprida até o pulso, punho de pele
    function braco(ombro, cotovelo, punho, cr, lado) {
      var dx = punho[0] - cotovelo[0], dy = punho[1] - cotovelo[1], dz = punho[2] - cotovelo[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      var pul = [punho[0] - dx / l * 0.075, punho[1] - dy / l * 0.075, punho[2] - dz / l * 0.075];
      cap(ombro, cotovelo, 0.037, cr.camisa); cap(cotovelo, pul, 0.032, cr.camisa);
      cap(pul, punho, 0.03, cr.pele);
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
        cap(b0, b1, 0.0125, cr.pele); cap(b1, b2, 0.0108, mod(cr.pele, 0.93));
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
    if (est.pote && P.Pote3D && P.Pote3D.disponivel()) partes.push({ k: 4, a: [ce[0], ce[1] + 0.085, ce[2]], r: 0.20, pote: est.pote, carr: est.carr || 0, zoff: 0.06 });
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
        cap(quadril, joe, 0.078, cor.bermuda); cap(joe, tn, 0.056, cor.pele);
        cap([tn[0] - f[0] * 0.02, tn[1] - 0.02, tn[2] - f[2] * 0.02], [tn[0] + f[0] * 0.12, tn[1] - 0.045, tn[2] + f[2] * 0.12], 0.052, cor.tenis);
      }
      cap(cint, pesc, 0.135, cor.camisa, 2);          // tronco
      cap([cint[0], cint[1] + 0.02, cint[2]], [cint[0], cint[1] - 0.06, cint[2]], 0.14, cor.bermuda);
      cap(pesc, [cab[0], cab[1] - 0.05, cab[2]], 0.045, cor.pele);
      partes.push({ k: 2, a: cab, fd: fd, r: 0.105, c: cor.pele, cab: cor.cabelo, bone: cor.bone });
    } else {
      // em primeira pessoa mostra só um pedaço do ombro para os braços não "flutuarem"
      cap(sR, [sR[0] - r[0] * 0.05, sR[1] - 0.02, sR[2] - r[2] * 0.05], 0.06, cor.camisa);
    }
    // fio saindo do pote até a mão que guia
    partes.push({ k: 3, a: [ce[0], ce[1] + 0.17, ce[2]], b: maoDes, c: est.corLinha || '#ff8a3d', carr: est.carr || 0 });

    // ordena do mais distante para o mais perto e desenha
    var i2, p, z;
    for (i2 = 0; i2 < partes.length; i2++) {
      p = partes[i2];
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
        var w = Math.max(1.5, 2 * p.r * cam.foco / ((C[2] + C2[2]) * 0.5));
        ctx.strokeStyle = mod(p.c, 0.45); ctx.lineWidth = w + 2.2;
        ctx.beginPath(); ctx.moveTo(S1[0], S1[1]); ctx.lineTo(S2[0], S2[1]); ctx.stroke();
        ctx.strokeStyle = p.c; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(S1[0], S1[1]); ctx.lineTo(S2[0], S2[1]); ctx.stroke();
        var o = w * 0.2;
        ctx.strokeStyle = mod(p.c, 0.72); ctx.lineWidth = Math.max(1, w * 0.55);       // sombra do lado oposto ao sol
        ctx.beginPath(); ctx.moveTo(S1[0] + o * 0.9, S1[1] + o * 0.5); ctx.lineTo(S2[0] + o * 0.9, S2[1] + o * 0.5); ctx.stroke();
        ctx.strokeStyle = mod(p.c, 1.1); ctx.lineWidth = Math.max(1, w * 0.5);          // luz difusa
        ctx.beginPath(); ctx.moveTo(S1[0] - o * 0.35, S1[1] - o * 0.35); ctx.lineTo(S2[0] - o * 0.35, S2[1] - o * 0.35); ctx.stroke();
        ctx.strokeStyle = mod(p.c, 1.34); ctx.lineWidth = Math.max(1, w * 0.2);        // brilho
        ctx.beginPath(); ctx.moveTo(S1[0] - o, S1[1] - o); ctx.lineTo(S2[0] - o, S2[1] - o); ctx.stroke();
        if (p.c === cor0camisa && w > 9) {                                              // dobras do tecido da manga
          ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1;
          for (var fd2 = 1; fd2 < 4; fd2++) { var tf = fd2 / 4, fx2 = S1[0] + (S2[0] - S1[0]) * tf, fy2 = S1[1] + (S2[1] - S1[1]) * tf; ctx.beginPath(); ctx.moveTo(fx2 - w * 0.4, fy2 + w * 0.12); ctx.lineTo(fx2 + w * 0.4, fy2 - w * 0.08); ctx.stroke(); }
        }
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

  /* cabeça com cabelo, olhos e boné */
  H.cabeca = function (ctx, cam, p, s, rr, c) {
    var tx = cam.pos[0] - p.a[0], ty = cam.pos[1] - p.a[1], tz = cam.pos[2] - p.a[2], tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
    var frente = (p.fd[0] * tx + p.fd[1] * ty + p.fd[2] * tz) / tl;        // 1 = rosto virado para a câmera
    var hc = [p.a[0] - p.fd[0] * 0.04, p.a[1] + 0.02, p.a[2] - p.fd[2] * 0.04], sh = [0, 0, 0], q = [0, 0, 0];
    cam.cam(hc[0], hc[1], hc[2], q); cam.tela(q, sh);
    var hr = rr * 1.06;
    ctx.fillStyle = mod(p.c, 0.5); ctx.beginPath(); ctx.arc(s[0], s[1], rr + 1.1, 0, 6.283); ctx.fill();
    ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(s[0], s[1], rr, 0, 6.283); ctx.fill();
    ctx.fillStyle = p.cab;
    if (frente > 0.35) {                      // de frente: só a franja e o topo do cabelo
      ctx.beginPath(); ctx.arc(s[0], s[1] - rr * 0.08, rr * 1.04, Math.PI * 1.06, Math.PI * 1.94, false); ctx.lineTo(s[0], s[1] - rr * 0.2); ctx.closePath(); ctx.fill();
    } else { ctx.beginPath(); ctx.arc(sh[0], sh[1], hr, 0, 6.283); ctx.fill(); }
    if (frente > 0.3) {
      var ang = Math.atan2(p.fd[0], p.fd[2]), ex = Math.cos(ang), ez = -Math.sin(ang), re = [0, 0, 0];
      ctx.fillStyle = '#1b1410';
      for (var l = -1; l <= 1; l += 2) {
        var ey = [p.a[0] + p.fd[0] * 0.085 + ex * 0.04 * l, p.a[1] + p.fd[1] * 0.085 + 0.012, p.a[2] + p.fd[2] * 0.085 + ez * 0.04 * l];
        cam.cam(ey[0], ey[1], ey[2], q); if (q[2] < NEAR) continue; cam.tela(q, re);
        ctx.beginPath(); ctx.arc(re[0], re[1], Math.max(1, 0.012 * cam.foco / q[2]), 0, 6.283); ctx.fill();
      }
    }
    if (p.bone) {
      ctx.fillStyle = p.bone; ctx.beginPath(); ctx.arc(sh[0], sh[1] - rr * 0.05, hr * 1.04, Math.PI, 0, false); ctx.closePath(); ctx.fill();
      if (frente > -0.1) { ctx.fillStyle = mod(p.bone, 0.7); ctx.beginPath(); ctx.ellipse(s[0], s[1] - rr * 0.2, rr * 1.05, rr * 0.2, 0, 0, 6.283); ctx.fill(); }
    }
  };

  H.CORES = [
    { camisa: '#e8503a', bermuda: '#2b4a7a', pele: '#d9a074', cabelo: '#2a1b12', tenis: '#f2f2f2', bone: null },
    { camisa: '#2f9bd6', bermuda: '#3a3a44', pele: '#b9825a', cabelo: '#15110e', tenis: '#e8e8e8', bone: '#ffd23b' },
    { camisa: '#f2c230', bermuda: '#1f6a3a', pele: '#f0c9a4', cabelo: '#6b3d1c', tenis: '#222', bone: null },
    { camisa: '#7bbf4a', bermuda: '#8a5a3a', pele: '#8a5a3a', cabelo: '#0e0b09', tenis: '#fafafa', bone: '#e8503a' }
  ];
})();
