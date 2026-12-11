/* PIPA · entrada: teclado e GESTOS na tela (sem botões para empinar).
   Segure e arraste o dedo/mouse na tela:
     · para CIMA   → dá linha (a pipa sobe/empina); quanto mais longe do ponto de partida, mais rápido;
     · para BAIXO devagar → recolhe linha (puxa a pipa para perto);
     · para BAIXO rápido (arrancada) → puxão forte (desbicar), com força proporcional à velocidade;
     · para os lados → olha em volta (a câmera volta a seguir a pipa quando solta).
   No celular a parte esquerda da tela (34 %) é o analógico para andar. Teclado: WASD anda, Shift corre,
   Espaço = puxão, Z recolhe, X solta, R relança, C câmera, Esc/P pausa. Roda do mouse também dá/recolhe linha. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};

  var E = {
    e: { mx: 0, mz: 0, correr: false, dYaw: 0, carretel: 0, puxao: false, puxaForca: 0, relancar: false, pausa: false, camera: false, arrastando: false },
    teclas: {}, ativo: false, toque: false, canvas: null, sensX: 0.0042
  };
  var stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
  var g = { id: null, x: 0, y: 0, ay: 0, hist: [], tPux: 0, carr: 0 };
  var ZMORTA = 14, ZALC = 110, SALTO = 150;

  E.ligar = function (canvas, overlay) {
    E.canvas = canvas; E.overlay = overlay;
    window.addEventListener('keydown', function (ev) {
      if (!E.ativo) return;
      var k = ev.code; E.teclas[k] = true;
      if (k === 'Space' || k === 'ArrowUp' || k === 'ArrowDown') ev.preventDefault();
      if (k === 'Space' && !ev.repeat) { E.e.puxao = true; E.e.puxaForca = 2.5; }
      if (k === 'KeyR') E.e.relancar = true;
      if (k === 'KeyC') E.e.camera = true;
      if (k === 'Escape' || k === 'KeyP') E.e.pausa = true;
    });
    window.addEventListener('keyup', function (ev) { E.teclas[ev.code] = false; });
    window.addEventListener('blur', function () { E.teclas = {}; });
    canvas.addEventListener('wheel', function (ev) { if (E.ativo) { ev.preventDefault(); E.roda = (E.roda || 0) + ev.deltaY; } }, { passive: false });
    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    canvas.style.touchAction = 'none';

    canvas.addEventListener('pointerdown', function (ev) {
      if (!E.ativo) return;
      if (ev.pointerType === 'touch') E.toque = true;
      var r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      try { canvas.setPointerCapture(ev.pointerId); } catch (x2) {}
      if (ev.pointerType === 'touch' && x < r.width * 0.34 && stick.id === null) { stick.id = ev.pointerId; stick.x0 = stick.x = x; stick.y0 = stick.y = y; return; }
      if (g.id === null) { g.id = ev.pointerId; g.x = x; g.y = y; g.ay = y; g.hist = [[performance.now(), y]]; g.carr = 0; E.e.arrastando = true; }
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!E.ativo) return;
      var r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (ev.pointerId === stick.id) { stick.x = x; stick.y = y; return; }
      if (ev.pointerId !== g.id) return;
      var dx = x - g.x; g.x = x; g.y = y;
      E.e.dYaw += dx * E.sensX * (ev.pointerType === 'touch' ? 1.1 : 1);
      var agora = performance.now(); g.hist.push([agora, y]);
      while (g.hist.length > 2 && agora - g.hist[0][0] > 220) g.hist.shift();
      // velocidade vertical nos últimos ~130 ms
      var ref = g.hist[0]; for (var i = 0; i < g.hist.length; i++) { if (agora - g.hist[i][0] <= 130) { ref = g.hist[i]; break; } }
      var dt = Math.max(0.03, (agora - ref[0]) / 1000), vy = (y - ref[1]) / dt, esc = Math.max(0.7, Math.min(1.5, r.height / 720));
      if (vy > 950 * esc && (y - ref[1]) > 55 * esc && agora - g.tPux > 450) {
        g.tPux = agora; E.e.puxao = true;
        E.e.puxaForca = Math.max(1.5, Math.min(2.9, 1.5 + (vy / esc - 950) / 1300 * 1.4));
        g.ay = y; g.hist = [[agora, y]];                       // depois da arrancada não recolhe linha por reflexo
      }
      // analógico por deslocamento: acima do ponto de partida = dar linha, abaixo = recolher
      var off = y - g.ay;
      if (off > SALTO) g.ay = y - SALTO; else if (off < -SALTO) g.ay = y + SALTO;
    });
    function fim(ev) {
      if (ev.pointerId === stick.id) { stick.id = null; stick.x = stick.x0; stick.y = stick.y0; }
      if (ev.pointerId === g.id) { g.id = null; E.e.arrastando = false; }
    }
    canvas.addEventListener('pointerup', fim); canvas.addEventListener('pointercancel', fim);
    canvas.addEventListener('lostpointercapture', fim);

    // botões na tela: pausa, câmera e relançar
    if (!overlay) return;
    Array.prototype.forEach.call(overlay.querySelectorAll('[data-acao]'), function (b) {
      var a = b.getAttribute('data-acao');
      b.addEventListener('pointerdown', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (a === 'relancar') E.e.relancar = true; if (a === 'pausa') E.e.pausa = true; if (a === 'camera') E.e.camera = true;
      });
    });
  };

  /* chamado uma vez por quadro: consolida o estado */
  E.ler = function () {
    var e = E.e, t = E.teclas, mx = 0, mz = 0;
    if (t.KeyW || t.ArrowUp) mz += 1; if (t.KeyS || t.ArrowDown) mz -= 1;
    if (t.KeyD || t.ArrowRight) mx += 1; if (t.KeyA || t.ArrowLeft) mx -= 1;
    var correrToque = false;
    if (stick.id !== null) {
      var dx = stick.x - stick.x0, dy = stick.y - stick.y0, r = 55, l = Math.sqrt(dx * dx + dy * dy);
      if (l > 6) { var k = Math.min(1, l / r); mx += dx / l * k; mz += -dy / l * k; if (l > r * 1.25) correrToque = true; }
    }
    var n = Math.sqrt(mx * mx + mz * mz); if (n > 1) { mx /= n; mz /= n; }
    e.mx = mx; e.mz = mz;
    e.correr = !!(t.ShiftLeft || t.ShiftRight || correrToque);
    var c = 0;
    if (g.id !== null) {
      var off = g.y - g.ay, a = Math.abs(off);
      if (a > ZMORTA) c = -Math.sign(off) * Math.min(1, (a - ZMORTA) / ZALC);
      if (c < 0) c *= 0.8;                                      // recolher é mais manso que dar linha
    }
    if (t.KeyX || t.KeyE) c = 1; if (t.KeyZ || t.KeyQ) c = -1;
    if (E.roda) { c = E.roda < 0 ? -1 : 1; E.roda = E.roda * 0.5; if (Math.abs(E.roda) < 4) E.roda = 0; }
    g.carr += (c - g.carr) * 0.35; e.carretel = Math.abs(g.carr) < 0.02 ? 0 : g.carr;
    return e;
  };
  E.consumir = function () { var e = E.e; e.dYaw = 0; e.puxao = false; e.relancar = false; e.pausa = false; e.camera = false; };
  E.stickVis = function () { return stick.id !== null ? { x0: stick.x0, y0: stick.y0, x: stick.x, y: stick.y } : null; };
  /* para desenhar a dica do gesto: ponto de partida e posição atual */
  E.gestoVis = function () { return g.id !== null ? { x: g.x, y: g.y, ay: g.ay, c: g.carr } : null; };
  E.liberarPonteiro = function () { };

  P.Entrada = E;
})();
