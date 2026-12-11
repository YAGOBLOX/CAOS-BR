/* PIPA · retrato da pipa para o menu de escolha (Canvas 2D): papel de seda com fibras e vincos, varetas de bambu
   vistas por transparência, borda dobrada, cabresto com nó, linha e rabiola balançando. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};
  var R = P.Retrato = {};

  function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function mod(c, f) { return P.Humano ? P.Humano.mod(c, f) : c; }

  /* desenha a pipa `def` com as cores `cores` no canvas; t = tempo em segundos (balanço) */
  R.pipa = function (canvas, def, cores, t) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = canvas.clientWidth || 300, H = canvas.clientHeight || 300;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    var M = P.Pipas.malha(def), v = def.visual, i, k;
    var alt = def.h * 0.9, S = Math.min(H * 0.50 / alt, W * 0.62 / (def.w * 0.95));
    var cx = W * 0.5, cy = H * 0.40, ang = Math.sin(t * 0.8) * 0.05 - 0.10;
    var ca = Math.cos(ang), sa = Math.sin(ang);
    function X(p) { var x = p[0], y = p[1] - 0.0; return [cx + (x * ca - y * sa) * S, cy - (x * sa + y * ca) * S]; }
    var luz = [-0.45, 0.55, 0.70], ll = Math.sqrt(luz[0] * luz[0] + luz[1] * luz[1] + luz[2] * luz[2]); luz = luz.map(function (q) { return q / ll; });
    // sombra projetada no "chão" do cartão
    ctx.save(); ctx.translate(S * 0.06, S * 0.10);
    ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.filter = 'blur(' + Math.round(S * 0.05) + 'px)'; ctx.beginPath();
    M.cont.forEach(function (p, n) { var q = X(p); if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.filter = 'none';

    // rabiola
    var anc = X(M.ancora), rv = v.rabiola, seg = rv.seg * S * 1.5, pts = [anc];
    for (i = 1; i <= rv.n; i++) { var pr = pts[i - 1]; pts.push([pr[0] + Math.sin(t * 2.1 + i * 0.55) * seg * 0.45 + i * 0.5, pr[1] + seg * (0.92 + 0.02 * i)]); }
    var alvoY = H * 0.97;
    for (i = 0; i < pts.length; i++) if (pts[i][1] > alvoY) { pts.length = i; break; }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (rv.estilo === 'fita') {
      for (i = 1; i < pts.length; i++) {
        var wd = S * rv.larg * 1.5 * (1 - i / (rv.n + 4)), cor = cores[(i >> 2) % 2 ? 1 : 0];
        ctx.strokeStyle = mod(cor, 0.55); ctx.lineWidth = wd + 2; ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
        ctx.strokeStyle = cor; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(1, wd * 0.25); ctx.beginPath(); ctx.moveTo(pts[i - 1][0] - wd * 0.2, pts[i - 1][1]); ctx.lineTo(pts[i][0] - wd * 0.2, pts[i][1]); ctx.stroke();
      }
    } else {
      ctx.strokeStyle = 'rgba(235,235,235,0.9)'; ctx.lineWidth = 1.4; ctx.beginPath(); pts.forEach(function (p, n) { if (n) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
      for (i = 1; i < pts.length; i++) {                                      // lacinhos de pano
        var c = cores[i % 4], pp = pts[i], bw = S * rv.larg * 1.1, bh = bw * 1.7;
        ctx.fillStyle = c; ctx.strokeStyle = mod(c, 0.55); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pp[0], pp[1]); ctx.lineTo(pp[0] - bw, pp[1] - bh * 0.35); ctx.lineTo(pp[0] - bw * 0.9, pp[1] + bh * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pp[0], pp[1]); ctx.lineTo(pp[0] + bw, pp[1] - bh * 0.35); ctx.lineTo(pp[0] + bw * 0.9, pp[1] + bh * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = mod(c, 0.7); ctx.beginPath(); ctx.arc(pp[0], pp[1], bw * 0.22, 0, 6.283); ctx.fill();
      }
    }

    // varetas por trás (aparecem através do papel)
    function vareta(alfa, larg) {
      ctx.lineCap = 'round';
      M.varetas.forEach(function (vp) {
        ctx.strokeStyle = 'rgba(120,80,38,' + alfa + ')'; ctx.lineWidth = larg + 1.5; ctx.beginPath();
        vp.forEach(function (p, n) { var q = X(p); if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
        ctx.strokeStyle = 'rgba(214,170,98,' + Math.min(1, alfa + 0.15) + ')'; ctx.lineWidth = larg; ctx.beginPath();
        vp.forEach(function (p, n) { var q = X(p); if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
      });
    }
    var rand = rnd(def.id.length * 977 + 13);
    // papel: cada triângulo com degradê do centro para a borda e luz pela barriga
    M.tris.forEach(function (T3) {
      var a = T3.p[0], b = T3.p[1], c = T3.p[2];
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      var ld = (nx * luz[0] + ny * luz[1] + nz * luz[2]) / nl, cor = cores[T3.c % cores.length];
      var A = X(a), B = X(b), C = X(c), mx = (B[0] + C[0]) / 2, my = (B[1] + C[1]) / 2;
      var g = ctx.createLinearGradient(A[0], A[1], mx, my);
      g.addColorStop(0, mod(cor, 1.10 + 0.30 * Math.max(0, ld))); g.addColorStop(1, mod(cor, 0.80 + 0.2 * ld));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.closePath(); ctx.fill();
    });
    vareta(0.34, Math.max(2, S * 0.014));
    // textura do papel e vincos, recortados no formato da pipa
    ctx.save(); ctx.beginPath();
    M.cont.forEach(function (p, n) { var q = X(p); if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.clip();
    for (i = 0; i < 900; i++) {
      var fx = cx + (rand() - 0.5) * S * 1.3 * def.w, fy = cy + (rand() - 0.5) * S * 1.1 * def.h, fa = rand() * 6.283, fl = 3 + rand() * 9;
      ctx.strokeStyle = rand() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(60,40,30,0.07)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); ctx.stroke();
    }
    for (i = 0; i < 7; i++) {                                              // vincos suaves
      var x0 = cx + (rand() - 0.5) * S * 0.7, y0 = cy + (rand() - 0.5) * S * 0.7, x1 = x0 + (rand() - 0.5) * S * 0.5, y1 = y0 + (rand() - 0.5) * S * 0.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 8, (y0 + y1) / 2 - 6, x1, y1); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.07)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + 1.5, y0 + 1.5); ctx.quadraticCurveTo((x0 + x1) / 2 + 9.5, (y0 + y1) / 2 - 4.5, x1 + 1.5, y1 + 1.5); ctx.stroke();
    }
    // brilho de papel liso (faixa diagonal)
    var gb = ctx.createLinearGradient(cx - S * 0.5, cy - S * 0.5, cx + S * 0.2, cy + S * 0.3);
    gb.addColorStop(0, 'rgba(255,255,255,0.22)'); gb.addColorStop(0.45, 'rgba(255,255,255,0)'); gb.addColorStop(1, 'rgba(0,0,0,0.10)');
    ctx.fillStyle = gb; ctx.fillRect(0, 0, W, H);
    // enfeites de papel colado
    if (v.enfeite === 'estrela') {
      ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath();
      for (k = 0; k < 10; k++) { var rr = (k & 1) ? 0.045 : 0.12, an = k * Math.PI / 5 - Math.PI / 2, q = X([M.centro[0] + Math.cos(an) * rr * def.w, M.centro[1] + Math.sin(an) * rr * def.h]); if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.stroke();
    } else if (v.enfeite === 'losango' || v.enfeite === 'borda' || v.enfeite === 'listras') {
      M.tris.forEach(function (T3) {
        var A = X(T3.p[0]), B = X(T3.p[1]), C = X(T3.p[2]), gx = (A[0] + B[0] + C[0]) / 3, gy = (A[1] + B[1] + C[1]) / 3;
        var passos = v.enfeite === 'listras' ? [0.75, 0.45] : [v.enfeite === 'borda' ? 0.74 : 0.5];
        passos.forEach(function (kk) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.moveTo(gx + (A[0] - gx) * kk, gy + (A[1] - gy) * kk); ctx.lineTo(gx + (B[0] - gx) * kk, gy + (B[1] - gy) * kk); ctx.lineTo(gx + (C[0] - gx) * kk, gy + (C[1] - gy) * kk); ctx.closePath(); ctx.fill(); });
      });
    }
    ctx.restore();
    // fita da borda (papel dobrado) e costura
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.80)'; ctx.lineWidth = Math.max(3, S * 0.022); ctx.beginPath();
    M.cont.forEach(function (p, n) { var q = X(p); if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1; ctx.stroke();
    if (v.forma === 'tres') vareta(1, Math.max(2.5, S * 0.016));          // topo aberto: varetas à mostra
    // nós de bambu nas varetas
    ctx.strokeStyle = 'rgba(90,58,24,0.55)'; ctx.lineWidth = 1;
    M.varetas.forEach(function (vp, n) {
      for (i = 1; i < vp.length - 1; i += 2) { var q = X(vp[i]); ctx.beginPath(); ctx.moveTo(q[0] - 2, q[1] - 2); ctx.lineTo(q[0] + 2, q[1] + 2); ctx.stroke(); }
    });
    // cabresto e nó
    var knot = X([0, def.cabresto[1], 0.2]); ctx.strokeStyle = 'rgba(245,245,245,0.9)'; ctx.lineWidth = 1.2; ctx.beginPath();
    M.cabrestoPts.forEach(function (p) { var q = X(p); ctx.moveTo(knot[0], knot[1]); ctx.lineTo(q[0], q[1]); }); ctx.stroke();
    ctx.fillStyle = '#f3efe4'; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(knot[0], knot[1], Math.max(2.5, S * 0.012), 0, 6.283); ctx.fill(); ctx.stroke();
    // linha que sai do nó
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(knot[0], knot[1]); ctx.quadraticCurveTo(knot[0] - S * 0.25, knot[1] + S * 0.4, W * 0.04, H * 0.98); ctx.stroke();
  };
})();
