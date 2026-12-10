/* PIPA · entrada: teclado, mouse (olhar com o ponteiro travado) e toque (direcional + botões).
   Lê-se `Entrada.e` a cada quadro; ações pontuais (puxão, relançar...) viram `true` uma vez e são consumidas. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};

  var E = {
    e: { mx: 0, mz: 0, correr: false, dYaw: 0, dPitch: 0, puxao: false, recolher: false, soltar: false, relancar: false, pausa: false, camera: false },
    teclas: {}, ativo: false, toque: false, canvas: null,
    sensM: 0.0024, sensT: 0.0052
  };
  var stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 }, olhar = { id: null, x: 0, y: 0 };
  var botoes = {};

  E.ligar = function (canvas, overlay) {
    E.canvas = canvas; E.overlay = overlay;
    window.addEventListener('keydown', function (ev) {
      if (!E.ativo) return;
      var k = ev.code; E.teclas[k] = true;
      if (k === 'Space' || k === 'ArrowUp' || k === 'ArrowDown') ev.preventDefault();
      if (k === 'Space') E.e.puxao = true;
      if (k === 'KeyR') E.e.relancar = true;
      if (k === 'KeyC') E.e.camera = true;
      if (k === 'Escape' || k === 'KeyP') E.e.pausa = true;
    });
    window.addEventListener('keyup', function (ev) { E.teclas[ev.code] = false; });
    window.addEventListener('blur', function () { E.teclas = {}; });
    canvas.addEventListener('mousedown', function (ev) {
      if (!E.ativo || E.toque) return;
      if (document.pointerLockElement !== canvas) { try { canvas.requestPointerLock(); } catch (x) {} return; }
      if (ev.button === 0) E.e.puxao = true;
    });
    // ao travar o ponteiro alguns navegadores entregam um "pulo" enorme de movimento: descarta o primeiro instante e saltos absurdos
    document.addEventListener('pointerlockchange', function () { E.ignorarAte = performance.now() + 250; E.e.dYaw = 0; E.e.dPitch = 0; });
    document.addEventListener('mousemove', function (ev) {
      if (!E.ativo || document.pointerLockElement !== canvas) return;
      if (performance.now() < (E.ignorarAte || 0)) return;
      if (Math.abs(ev.movementX) > 220 || Math.abs(ev.movementY) > 220) return;
      E.e.dYaw += ev.movementX * E.sensM; E.e.dPitch -= ev.movementY * E.sensM;
    });
    canvas.addEventListener('wheel', function (ev) { if (E.ativo) { ev.preventDefault(); E.roda = (E.roda || 0) + ev.deltaY; } }, { passive: false });
    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    ligarToque(canvas, overlay);
  };

  function ligarToque(canvas, overlay) {
    function pos(t) { var r = canvas.getBoundingClientRect(); return [t.clientX - r.left, t.clientY - r.top, r.width, r.height]; }
    canvas.addEventListener('touchstart', function (ev) {
      if (!E.ativo) return; E.toque = true; ev.preventDefault();
      for (var i = 0; i < ev.changedTouches.length; i++) {
        var t = ev.changedTouches[i], p = pos(t);
        if (p[0] < p[2] * 0.45 && stick.id === null) { stick.id = t.identifier; stick.x0 = stick.x = p[0]; stick.y0 = stick.y = p[1]; }
        else if (olhar.id === null) { olhar.id = t.identifier; olhar.x = p[0]; olhar.y = p[1]; }
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', function (ev) {
      if (!E.ativo) return; ev.preventDefault();
      for (var i = 0; i < ev.changedTouches.length; i++) {
        var t = ev.changedTouches[i], p = pos(t);
        if (t.identifier === stick.id) { stick.x = p[0]; stick.y = p[1]; }
        else if (t.identifier === olhar.id) { E.e.dYaw += (p[0] - olhar.x) * E.sensT; E.e.dPitch -= (p[1] - olhar.y) * E.sensT; olhar.x = p[0]; olhar.y = p[1]; }
      }
    }, { passive: false });
    function fim(ev) {
      for (var i = 0; i < ev.changedTouches.length; i++) {
        var id = ev.changedTouches[i].identifier;
        if (id === stick.id) { stick.id = null; stick.x = stick.x0; stick.y = stick.y0; }
        if (id === olhar.id) olhar.id = null;
      }
    }
    canvas.addEventListener('touchend', fim); canvas.addEventListener('touchcancel', fim);
    // botões na tela (criados em index.html com data-acao)
    if (!overlay) return;
    var bs = overlay.querySelectorAll('[data-acao]');
    Array.prototype.forEach.call(bs, function (b) {
      var a = b.getAttribute('data-acao');
      function dn(ev) { ev.preventDefault(); E.toque = true; botoes[a] = true; if (a === 'puxao') E.e.puxao = true; if (a === 'relancar') E.e.relancar = true; if (a === 'pausa') E.e.pausa = true; if (a === 'camera') E.e.camera = true; if (a === 'correr') botoes.correr = !botoes.correr; b.classList.add('ativo'); }
      function up(ev) { ev.preventDefault(); if (a !== 'correr') botoes[a] = false; if (a !== 'correr') b.classList.remove('ativo'); }
      b.addEventListener('touchstart', dn, { passive: false }); b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up, { passive: false });
      b.addEventListener('mousedown', function (ev) { if (E.toque || !E.ativo) return; dn(ev); }); b.addEventListener('mouseup', up); b.addEventListener('mouseleave', up);
    });
  }

  /* chamado uma vez por quadro: consolida o estado */
  E.ler = function () {
    var e = E.e, t = E.teclas, mx = 0, mz = 0;
    if (t.KeyW || t.ArrowUp) mz += 1; if (t.KeyS || t.ArrowDown) mz -= 1;
    if (t.KeyD || t.ArrowRight) mx += 1; if (t.KeyA || t.ArrowLeft) mx -= 1;
    if (stick.id !== null) {
      var dx = stick.x - stick.x0, dy = stick.y - stick.y0, r = 55, l = Math.sqrt(dx * dx + dy * dy);
      if (l > 6) { var k = Math.min(1, l / r); mx += dx / l * k; mz += -dy / l * k; }
    }
    var n = Math.sqrt(mx * mx + mz * mz); if (n > 1) { mx /= n; mz /= n; }
    e.mx = mx; e.mz = mz;
    e.correr = !!(t.ShiftLeft || t.ShiftRight || botoes.correr);
    e.recolher = !!(t.KeyZ || t.KeyQ || botoes.recolher);
    e.soltar = !!(t.KeyX || t.KeyE || botoes.soltar);
    if (E.roda) { if (E.roda < 0) e.recolher = true; else e.soltar = true; E.roda = E.roda * 0.5; if (Math.abs(E.roda) < 4) E.roda = 0; }
    return e;
  };
  E.consumir = function () { var e = E.e; e.dYaw = 0; e.dPitch = 0; e.puxao = false; e.relancar = false; e.pausa = false; e.camera = false; };
  E.stickVis = function () { return stick.id !== null ? { x0: stick.x0, y0: stick.y0, x: stick.x, y: stick.y } : null; };
  E.liberarPonteiro = function () { if (document.pointerLockElement) document.exitPointerLock(); };

  P.Entrada = E;
})();
