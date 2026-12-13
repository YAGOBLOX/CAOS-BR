/* PIPA · entrada: teclado e GESTOS individuais na tela. Cada gesto é UM comando (nada automático nem contínuo):
     · arrastar de BAIXO para CIMA → soltar (uma pequena quantidade de linha por gesto);
     · arrastar de CIMA para BAIXO → puxar (uma puxada por gesto);
     · TOQUES repetidos → desbicar (uma desbicada por toque);
   a combinação desbicada + linha solta faz a pipa girar. Os gestos só valem dentro de `E.zona` (frações da tela;
   é só ajustar ali quando o dono indicar a região). O analógico de andar fica FIXO no canto inferior esquerdo e é
   independente dos gestos. Teclado: WASD anda, Shift corre, Espaço = desbicar, X = soltar, Z = puxar,
   R relança, C câmera, Esc/P pausa. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};

  var E = {
    e: { mx: 0, mz: 0, correr: false, soltar: false, puxar: false, desbicar: false, dirGesto: 0, relancar: false, pausa: false, camera: false, arrastando: false, empinar: false, guardar: false, alternar: false, lookX: 0, lookY: 0, olhaX: 0, olhaY: 0 },
    livre: false, teclas: {}, ativo: false, toque: false, canvas: null,
    zona: { x0: 0.36, x1: 1.0, y0: 0.14, y1: 0.97 },     // região (fração da tela) onde os gestos da pipa funcionam
    ult: null                                              // último comando, para o feedback visual {tipo, t}
  };
  var stick = { id: null, x: 0, y: 0 };
  var g = { id: null, x0: 0, y0: 0, x: 0, y: 0, t0: 0, feito: false, dxAcum: 0 };
  var LIM = 46;                                            // distância mínima (px, na escala 720p) para valer como arrastar

  /* centro e raio do analógico fixo (px de tela) */
  E.stickGeo = function (w, h) { var s = Math.max(0.8, Math.min(1.4, Math.min(w, h) / 480)), r = 56 * s; return { cx: Math.max(r + 22, w * 0.11), cy: h - r - 26, r: r }; };
  function emZona(x, y, w, h) { var z = E.zona; return x >= z.x0 * w && x <= z.x1 * w && y >= z.y0 * h && y <= z.y1 * h; }
  function cmd(tipo, dir) {
    var e = E.e; e[tipo] = true; if (dir) e.dirGesto = dir; E.ult = { tipo: tipo, t: performance.now() };
  }

  E.ligar = function (canvas, overlay) {
    E.canvas = canvas; E.overlay = overlay;
    window.addEventListener('keydown', function (ev) {
      if (!E.ativo) return;
      var k = ev.code; E.teclas[k] = true;
      if (k === 'Space' || k === 'ArrowUp' || k === 'ArrowDown') ev.preventDefault();
      if (ev.repeat) return;
      if (k === 'Space') cmd('desbicar'); if (k === 'KeyX' || k === 'KeyE') cmd('soltar'); if (k === 'KeyZ' || k === 'KeyQ') cmd('puxar');
      if (k === 'KeyR') E.e.relancar = true;
      if (k === 'KeyF') E.e.alternar = true;
      if (k === 'KeyC') E.e.camera = true;
      if (k === 'Escape' || k === 'KeyP') E.e.pausa = true;
    });
    window.addEventListener('keyup', function (ev) { E.teclas[ev.code] = false; });
    window.addEventListener('blur', function () { E.teclas = {}; });
    canvas.addEventListener('wheel', function (ev) {
      if (!E.ativo) return; ev.preventDefault();
      var agora = performance.now(); if (agora - (E.tRoda || 0) < 220) return; E.tRoda = agora;
      cmd(ev.deltaY < 0 ? 'puxar' : 'soltar');
    }, { passive: false });
    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    canvas.style.touchAction = 'none';

    canvas.addEventListener('pointerdown', function (ev) {
      if (!E.ativo) return;
      if (ev.pointerType === 'touch') E.toque = true;
      var r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, geo = E.stickGeo(r.width, r.height);
      try { canvas.setPointerCapture(ev.pointerId); } catch (x2) {}
      // analógico fixo: só reage perto da sua posição e não depende dos gestos
      if (stick.id === null && Math.hypot(x - geo.cx, y - geo.cy) < geo.r * 1.7) { stick.id = ev.pointerId; stick.x = x; stick.y = y; return; }
      if (g.id === null && (E.livre || emZona(x, y, r.width, r.height))) { g.id = ev.pointerId; g.x0 = g.x = x; g.y0 = g.y = y; g.t0 = performance.now(); g.feito = false; g.dxAcum = 0; E.e.arrastando = true; }
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!E.ativo) return;
      var r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (ev.pointerId === stick.id) { stick.x = x; stick.y = y; return; }
      if (ev.pointerId !== g.id) return;
      if (E.livre) { E.e.lookX += x - g.x; E.e.lookY += y - g.y; g.x = x; g.y = y; g.feito = true; return; }   // sem pipa: arrastar = olhar em volta
      g.x = x; g.y = y;
      if (g.feito) return;                                  // um toque na tela = no máximo um comando
      var dx = x - g.x0, dy = y - g.y0, esc = Math.max(0.7, Math.min(1.5, r.height / 720));
      if (Math.abs(dy) >= LIM * esc && Math.abs(dy) > Math.abs(dx) * 1.2) {
        g.feito = true; var dir = Math.abs(dx) > 14 * esc ? (dx > 0 ? 1 : -1) : 0;
        cmd(dy < 0 ? 'soltar' : 'puxar', dir);
      }
    });
    function fim(ev) {
      if (ev.pointerId === stick.id) stick.id = null;
      if (ev.pointerId === g.id) {
        var r = canvas.getBoundingClientRect(), esc = Math.max(0.7, Math.min(1.5, r.height / 720));
        var mov = Math.hypot(g.x - g.x0, g.y - g.y0), dur = performance.now() - g.t0;
        if (!g.feito && mov < 22 * esc && dur < 330 && E.ativo) {                          // toque curto = desbicada
          var z = E.zona, meio = (z.x0 + z.x1) * 0.5 * r.width;
          cmd('desbicar', g.x0 < meio ? -1 : 1);
        }
        g.id = null; E.e.arrastando = false;
      }
    }
    canvas.addEventListener('pointerup', fim); canvas.addEventListener('pointercancel', fim);

    // botões na tela: só pausa, câmera e relançar (não são controles da pipa)
    if (!overlay) return;
    Array.prototype.forEach.call(overlay.querySelectorAll('[data-acao]'), function (b) {
      var a = b.getAttribute('data-acao');
      b.addEventListener('pointerdown', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (a === 'relancar') E.e.relancar = true; if (a === 'pausa') E.e.pausa = true; if (a === 'camera') E.e.camera = true; if (a === 'empinar') E.e.empinar = true; if (a === 'guardar') E.e.guardar = true;
      });
    });
  };

  /* chamado uma vez por quadro: consolida o estado */
  E.ler = function () {
    var e = E.e, t = E.teclas, mx = 0, mz = 0, correrToque = false;
    if (t.KeyW || t.ArrowUp) mz += 1; if (t.KeyS || t.ArrowDown) mz -= 1;
    if (t.KeyD || t.ArrowRight) mx += 1; if (t.KeyA || t.ArrowLeft) mx -= 1;
    if (stick.id !== null && E.canvas) {
      var geo = E.stickGeo(E.canvas.clientWidth, E.canvas.clientHeight), dx = stick.x - geo.cx, dy = stick.y - geo.cy, l = Math.sqrt(dx * dx + dy * dy);
      if (l > 6) { var k = Math.min(1, l / geo.r); mx += dx / l * k; mz += -dy / l * k; if (l > geo.r * 1.2) correrToque = true; }
    }
    e.olhaX = (t.KeyL || t.KeyE && false ? 1 : 0) - (t.KeyJ ? 1 : 0); e.olhaY = (t.KeyI ? 1 : 0) - (t.KeyK ? 1 : 0);
    var n = Math.sqrt(mx * mx + mz * mz); if (n > 1) { mx /= n; mz /= n; }
    e.mx = mx; e.mz = mz;
    e.correr = !!(t.ShiftLeft || t.ShiftRight || correrToque);
    return e;
  };
  E.consumir = function () { var e = E.e; e.soltar = e.puxar = e.desbicar = false; e.dirGesto = 0; e.relancar = false; e.pausa = false; e.camera = false; e.empinar = false; e.guardar = false; e.alternar = false; e.lookX = 0; e.lookY = 0; };
  /* analógico fixo para desenhar: posição do botão fixa, a bolinha segue o dedo */
  E.stickVis = function (w, h) {
    var geo = E.stickGeo(w, h), x = geo.cx, y = geo.cy;
    if (stick.id !== null) { var dx = stick.x - geo.cx, dy = stick.y - geo.cy, l = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.min(l, geo.r) / l; x += dx * k; y += dy * k; }
    return { x0: geo.cx, y0: geo.cy, r: geo.r, x: x, y: y, ativo: stick.id !== null };
  };
  /* rastro do dedo no gesto atual (só para feedback visual; não é botão) */
  E.gestoVis = function () { return g.id !== null ? { x0: g.x0, y0: g.y0, x: g.x, y: g.y, feito: g.feito } : null; };
  E.liberarPonteiro = function () { };

  P.Entrada = E;
})();
