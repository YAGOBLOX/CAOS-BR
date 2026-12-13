/* PIPA · texturas procedurais (Canvas 2D, sem imagens externas): árvores realistas (carvalho/mangueira, ipê amarelo,
   ipê rosa, cipreste, palmeira), arbustos, prédios de bairro e nuvens volumosas. Tudo é desenhado UMA vez em
   canvas e depois só estampado (rápido). Cada árvore tem 3 níveis de neblina (perto, médio, longe). */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};
  var X = P.Texturas = {};
  var cache = {};

  function novo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a === undefined ? 1 : a) + ')'; }
  var NEBLINA = [203, 228, 238];

  /* luz vem de cima à esquerda: normal aproximada do ponto dentro de um lóbulo → claridade 0..1 */
  function luz(dx, dy, rad) { var nx = dx / rad, ny = dy / rad, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); return Math.max(0, Math.min(1, 0.5 + 0.5 * (-nx * 0.5 - ny * 0.62 + nz * 0.6))); }

  function folhas(x, lobos, n, pal, rnd, tam) {
    // pinta folhinhas: escuro por baixo/atrás, claro no lado do sol, pontos de brilho
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < n; i++) {
        var lb = lobos[(rnd() * lobos.length) | 0], a = rnd() * 6.283, d = Math.sqrt(rnd()) * lb[2];
        var px = lb[0] + Math.cos(a) * d, py = lb[1] + Math.sin(a) * d * 0.9;
        var L = luz(px - lb[0], py - lb[1], lb[2]) * (0.55 + 0.45 * rnd());
        if (pass === 0) L *= 0.55;
        var col = L < 0.5 ? mix(pal[0], pal[1], L * 2) : mix(pal[1], pal[2], (L - 0.5) * 2);
        var r = tam * (0.6 + rnd() * 0.9);
        x.fillStyle = rgb(col, pass ? 0.92 : 1);
        x.beginPath(); x.ellipse(px, py, r, r * (0.55 + rnd() * 0.3), rnd() * 3.14, 0, 6.283); x.fill();
        if (pass && rnd() < 0.08) { x.fillStyle = rgb(mix(pal[2], [255, 255, 220], 0.4), 0.8); x.beginPath(); x.arc(px - r * 0.2, py - r * 0.2, r * 0.35, 0, 6.283); x.fill(); }
      }
    }
  }

  function tronco(x, bx, by, altura, larg, cor, rnd, ramos) {
    var g = x.createLinearGradient(bx - larg, 0, bx + larg, 0);
    g.addColorStop(0, rgb(mix(cor, [0, 0, 0], 0.15))); g.addColorStop(0.35, rgb(mix(cor, [255, 235, 200], 0.18))); g.addColorStop(1, rgb(mix(cor, [0, 0, 0], 0.55)));
    x.fillStyle = g;
    x.beginPath(); x.moveTo(bx - larg * 1.5, by); x.bezierCurveTo(bx - larg * 0.7, by - altura * 0.2, bx - larg * 0.55, by - altura * 0.6, bx - larg * 0.4, by - altura);
    x.lineTo(bx + larg * 0.4, by - altura); x.bezierCurveTo(bx + larg * 0.55, by - altura * 0.6, bx + larg * 0.7, by - altura * 0.2, bx + larg * 1.5, by); x.closePath(); x.fill();
    // casca: riscos verticais
    x.strokeStyle = 'rgba(30,18,10,0.35)'; x.lineWidth = 1.2;
    for (var i = 0; i < 16; i++) { var u = (rnd() - 0.5) * larg * 1.7, y0 = by - rnd() * altura * 0.7; x.beginPath(); x.moveTo(bx + u, y0); x.lineTo(bx + u * 0.8, y0 - 10 - rnd() * 26); x.stroke(); }
    if (ramos) for (i = 0; i < ramos.length; i++) {
      var r = ramos[i]; x.strokeStyle = rgb(mix(cor, [0, 0, 0], 0.2)); x.lineWidth = r[4]; x.lineCap = 'round';
      x.beginPath(); x.moveTo(bx + r[0], by - altura * r[1]); x.quadraticCurveTo(bx + r[2] * 0.5, by - altura * r[1] - Math.abs(r[3]) * 0.4, bx + r[2], by - altura * r[1] - r[3]); x.stroke();
    }
  }

  function sombraChao(x, cx, cy, rx, ry) {
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, rx); g.addColorStop(0, 'rgba(15,35,15,0.35)'); g.addColorStop(1, 'rgba(15,35,15,0)');
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx); x.translate(-cx, -cy); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rx, 0, 6.283); x.fill(); x.restore();
  }

  function neblinar(cv, f) {
    var c = novo(cv.width, cv.height), x = c.getContext('2d');
    x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = rgb(NEBLINA, f); x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  var W = 384, H = 480;
  /* tipos: 0 carvalho/mangueira · 1 ipê amarelo · 2 ipê rosa · 3 cipreste · 4 palmeira */
  function desenharArvore(tipo) {
    var cv = novo(W, H), x = cv.getContext('2d'), rnd = rng(1000 + tipo * 77), bx = W / 2, by = H - 14, i;
    sombraChao(x, bx + 14, by, 110, 22);
    if (tipo === 4) {                                                   // palmeira-imperial
      var alt = H * 0.62, g = x.createLinearGradient(bx - 18, 0, bx + 18, 0);
      g.addColorStop(0, '#8d8676'); g.addColorStop(0.4, '#cfc8b6'); g.addColorStop(1, '#5d574b');
      x.fillStyle = g; x.beginPath(); x.moveTo(bx - 17, by); x.bezierCurveTo(bx - 12, by - alt * 0.4, bx - 9, by - alt * 0.7, bx - 10, by - alt); x.lineTo(bx + 10, by - alt); x.bezierCurveTo(bx + 9, by - alt * 0.7, bx + 12, by - alt * 0.4, bx + 17, by); x.fill();
      x.strokeStyle = 'rgba(60,55,45,0.45)'; x.lineWidth = 2; for (i = 0; i < 26; i++) { var yy = by - i * alt / 26; x.beginPath(); x.moveTo(bx - 14 + i * 0.2, yy); x.lineTo(bx + 14 - i * 0.2, yy - 3); x.stroke(); }
      x.fillStyle = '#6fa13a'; x.fillRect(bx - 9, by - alt - 36, 18, 36);
      for (i = 0; i < 15; i++) {                                         // palmas arqueadas
        var a = -Math.PI * 0.95 + (i / 14) * Math.PI * 0.9 + (rnd() - 0.5) * 0.2, len = 120 + rnd() * 50, ex = bx + Math.cos(a) * len, ey = by - alt - 34 + Math.sin(a) * len * 0.45 + len * 0.45 * Math.abs(Math.cos(a));
        var cx2 = bx + Math.cos(a) * len * 0.55, cy2 = by - alt - 34 + Math.sin(a) * len * 0.8 - 26;
        x.strokeStyle = '#2f6a22'; x.lineWidth = 3; x.beginPath(); x.moveTo(bx, by - alt - 34); x.quadraticCurveTo(cx2, cy2, ex, ey); x.stroke();
        for (var k = 1; k < 18; k++) {
          var t = k / 18, qx = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * cx2 + t * t * ex, qy = (1 - t) * (1 - t) * (by - alt - 34) + 2 * (1 - t) * t * cy2 + t * t * ey, l = 26 * (1 - t * 0.55);
          x.strokeStyle = k % 2 ? '#3f8a2c' : '#5ea83a'; x.lineWidth = 2; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + (Math.cos(a) > 0 ? 6 : -6), qy + l); x.stroke();
          x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + (Math.cos(a) > 0 ? -2 : 2), qy + l * 0.9); x.stroke();
        }
      }
      return cv;
    }
    if (tipo === 3) {                                                   // cipreste: coluna estreita
      var lobos = []; for (i = 0; i < 14; i++) lobos.push([bx + (rnd() - 0.5) * 20, by - 40 - i * 26, 48 - Math.abs(i - 6) * 2.4]);
      tronco(x, bx, by, 60, 9, [90, 62, 38], rnd);
      folhas(x, lobos, 2600, [[18, 45, 24], [38, 88, 40], [92, 150, 70]], rnd, 6);
      return cv;
    }
    var pal = tipo === 1 ? [[40, 78, 30], [82, 122, 44], [150, 175, 80]] : tipo === 2 ? [[40, 78, 34], [78, 124, 52], [132, 170, 88]] : [[20, 56, 28], [52, 112, 48], [128, 178, 82]];
    tronco(x, bx, by, 150, 15, [92, 66, 42], rnd, [[-4, 0.5, -70, 80, 9], [4, 0.55, 74, 76, 9], [0, 0.7, -26, 70, 7], [0, 0.72, 30, 74, 7]]);
    var lobos2 = [[bx, by - 270, 105], [bx - 92, by - 230, 78], [bx + 94, by - 232, 80], [bx - 52, by - 330, 70], [bx + 56, by - 326, 72], [bx - 6, by - 180, 70], [bx, by - 380, 54]];
    folhas(x, lobos2, 4200, pal, rnd, 7.5);
    if (tipo === 1 || tipo === 2) {                                     // copa florida (ipê): manchas de flor + pétalas no chão
      var flor = tipo === 1 ? [[255, 205, 40], [255, 232, 100]] : [[236, 120, 172], [250, 176, 208]];
      for (i = 0; i < 1500; i++) {
        var lb = lobos2[(rnd() * lobos2.length) | 0], a2 = rnd() * 6.283, d2 = Math.sqrt(rnd()) * lb[2] * 0.98, px = lb[0] + Math.cos(a2) * d2, py = lb[1] + Math.sin(a2) * d2 * 0.9, L = luz(px - lb[0], py - lb[1], lb[2]);
        x.fillStyle = rgb(mix(flor[0], flor[1], L), 0.95); x.beginPath(); x.arc(px, py, 3 + rnd() * 4, 0, 6.283); x.fill();
      }
      for (i = 0; i < 60; i++) { x.fillStyle = rgb(flor[0], 0.7); x.beginPath(); x.ellipse(bx + (rnd() - 0.5) * 220, by - rnd() * 8, 3, 1.5, 0, 0, 6.283); x.fill(); }
    }
    return cv;
  }

  function desenharArbusto(v) {
    var cv = novo(256, 170), x = cv.getContext('2d'), rnd = rng(300 + v), i, lobos = [[128, 100, 70], [74, 112, 50], [182, 112, 52], [128, 68, 46]];
    sombraChao(x, 138, 154, 100, 14);
    var pal = v ? [[34, 74, 36], [70, 128, 56], [150, 190, 90]] : [[28, 66, 34], [58, 112, 50], [124, 170, 80]];
    folhas(x, lobos, 900, pal, rnd, 5.2);
    if (v === 1) for (i = 0; i < 70; i++) { x.fillStyle = rgb(rnd() < 0.5 ? [255, 255, 255] : [255, 210, 80], 0.95); var a = rnd() * 6.283, d = Math.sqrt(rnd()) * 80; x.beginPath(); x.arc(128 + Math.cos(a) * d * 1.2, 96 + Math.sin(a) * d * 0.7, 2.4, 0, 6.283); x.fill(); }
    return cv;
  }

  /* prédios: fachada com janelas refletindo o céu, varandas, ar-condicionado, caixa-d'água; luz do sol à esquerda */
  function desenharPredio(tipo) {
    var cw = 256, ch = 512, cv = novo(cw, ch), x = cv.getContext('2d'), rnd = rng(900 + tipo * 31), i, j;
    var corpos = [[196, 176, 150], [170, 178, 190], [214, 196, 160], [150, 120, 108], [188, 190, 196]], cor = corpos[tipo % corpos.length];
    var altura = [440, 500, 380, 470, 330][tipo % 5], larg = [170, 150, 200, 160, 210][tipo % 5], x0 = (cw - larg) / 2, y0 = ch - altura;
    var g = x.createLinearGradient(x0, 0, x0 + larg, 0); g.addColorStop(0, rgb(mix(cor, [255, 245, 220], 0.2))); g.addColorStop(0.7, rgb(cor)); g.addColorStop(1, rgb(mix(cor, [30, 30, 50], 0.4)));
    x.fillStyle = g; x.fillRect(x0, y0, larg, altura);
    x.fillStyle = rgb(mix(cor, [0, 0, 0], 0.35)); x.fillRect(x0, y0 - 8, larg, 8);                       // laje
    var cols = tipo === 1 ? 6 : 5, lin = Math.floor(altura / 36), jw = larg / cols * 0.5, jh = 20;
    for (j = 1; j < lin; j++) for (i = 0; i < cols; i++) {
      var jx = x0 + (i + 0.5) * larg / cols - jw / 2, jy = y0 + j * 36 - 6, acesa = rnd() < 0.12;
      var gg = x.createLinearGradient(0, jy, 0, jy + jh); gg.addColorStop(0, acesa ? '#ffe9a8' : '#7fa8d4'); gg.addColorStop(1, acesa ? '#f0c068' : '#2d4f7c');
      x.fillStyle = gg; x.fillRect(jx, jy, jw, jh);
      x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.moveTo(jx, jy + jh); x.lineTo(jx + jw * 0.4, jy); x.lineTo(jx + jw * 0.65, jy); x.lineTo(jx + jw * 0.25, jy + jh); x.fill();
      x.fillStyle = rgb(mix(cor, [0, 0, 0], 0.3)); x.fillRect(jx - 2, jy + jh, jw + 4, 3);               // peitoril
      if (tipo !== 1 && j % 2 === 0 && rnd() < 0.5) { x.fillStyle = 'rgba(60,60,70,0.55)'; x.fillRect(jx - 3, jy + jh + 3, jw + 6, 6); x.fillStyle = '#e8e8ea'; x.fillRect(jx + jw * 0.2, jy + jh + 9, jw * 0.4, 8); }   // varanda/ar-condicionado
    }
    x.fillStyle = rgb(mix(cor, [0, 0, 0], 0.5)); x.fillRect(x0 + larg * 0.4, ch - 36, larg * 0.2, 36);   // porta
    if (tipo % 2 === 0) { x.fillStyle = '#9aa3ab'; x.fillRect(x0 + larg * 0.2, y0 - 34, 36, 26); x.fillStyle = '#7b848c'; x.fillRect(x0 + larg * 0.2 - 2, y0 - 38, 40, 6); }      // caixa-d'água
    var sh = x.createLinearGradient(0, y0, 0, ch); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.18)'); x.fillStyle = sh; x.fillRect(x0, y0, larg, altura);
    return { cv: cv, larg: larg, altura: altura + 8, asp: larg / (altura + 8), x0: x0, y0: y0 - 38 };
  }

  X.arvore = function (tipo, nivel) {
    var k = 'a' + tipo + '_' + nivel; if (cache[k]) return cache[k];
    var base = cache['a' + tipo + '_0'] || (cache['a' + tipo + '_0'] = desenharArvore(tipo));
    return nivel === 0 ? base : (cache[k] = neblinar(base, nivel === 1 ? 0.22 : 0.45));
  };
  X.arbusto = function (v) { var k = 'b' + v; return cache[k] || (cache[k] = desenharArbusto(v)); };
  X.predio = function (tipo, f) {
    var k = 'p' + tipo + '_' + f; if (cache[k]) return cache[k];
    var b = cache['p' + tipo + '_b'] || (cache['p' + tipo + '_b'] = desenharPredio(tipo)), c = neblinar(b.cv, f);
    return (cache[k] = { cv: c, asp: b.asp, larg: b.larg, altura: b.altura, x0: b.x0, y0: b.y0 });
  };
  X.W = W; X.H = H;

  /* nuvens cúmulos volumosas: base cinza-azulada, corpo branco, topo quente iluminado */
  X.nuvem = function (v) {
    var k = 'n' + v; if (cache[k]) return cache[k];
    var cv = novo(512, 220), x = cv.getContext('2d'), rnd = rng(40 + v * 13), n = 20 + (v % 3) * 4, pf = [], i, q;
    for (i = 0; i < n; i++) { var u = i / (n - 1), alt = Math.sin(u * Math.PI); pf.push([60 + u * 392 + (rnd() - 0.5) * 36, 150 - alt * (34 + rnd() * 40) + (rnd() - 0.5) * 18, 24 + rnd() * 26 + alt * 28]); }
    var passes = [[[120, 146, 186], 16, 0.75], [[214, 226, 244], 6, 0.95], [[255, 255, 255], -4, 1], [[255, 252, 242], -14, 0.7]];
    for (q = 0; q < passes.length; q++) for (i = 0; i < n; i++) {
      var f = pf[i], r = f[2] * (q === 3 ? 0.7 : 1), cx = f[0] - (q === 3 ? 6 : 0), cy = f[1] + passes[q][1], c = passes[q][0];
      var g = x.createRadialGradient(cx, cy, r * 0.1, cx, cy, r); g.addColorStop(0, rgb(c, passes[q][2])); g.addColorStop(0.72, rgb(c, passes[q][2] * 0.85)); g.addColorStop(1, rgb(c, 0));
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.fill();
    }
    x.globalCompositeOperation = 'destination-out';                       // base achatada
    var bg = x.createLinearGradient(0, 168, 0, 200); bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = bg; x.fillRect(0, 168, 512, 52);
    return (cache[k] = cv);
  };
})();
