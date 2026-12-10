/* PIPA · laboratório de linhas: duas linhas se cruzam, uma serra a outra, você vê tudo acontecer.
   Usa exatamente a mesma física do jogo (P.Ensaio). Há uma lupa sobre o ponto de cruzamento. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};

  function Laboratorio(canvas, painel) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.painel = painel;
    this.cena = new P.Cena({ seed: 5 });
    this.cam = new P.Camera(); this.cam2 = new P.Camera();
    this.az = 0.9; this.el = 0.28; this.dist = 9;
    this.vel = 1; this.rodando = false; this.bench = null; this.hist = []; this.fim = null;
    this.params = { A: 'vera-cruz-10', B: 'chilena', tensao: 0.25, pressao: 2.5, umidade: 0, amp: 1.0, freq: 1.6 };
    this.arrasto = null;
    var self = this;
    canvas.addEventListener('mousedown', function (e) { self.arrasto = [e.clientX, e.clientY]; });
    window.addEventListener('mouseup', function () { self.arrasto = null; });
    window.addEventListener('mousemove', function (e) { if (!self.arrasto) return; self.az -= (e.clientX - self.arrasto[0]) * 0.006; self.el = Math.max(-0.2, Math.min(1.2, self.el + (e.clientY - self.arrasto[1]) * 0.005)); self.arrasto = [e.clientX, e.clientY]; });
    canvas.addEventListener('wheel', function (e) { e.preventDefault(); self.dist = Math.max(3, Math.min(30, self.dist * (1 + e.deltaY * 0.001))); }, { passive: false });
    var tq = null;
    canvas.addEventListener('touchstart', function (e) { tq = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
    canvas.addEventListener('touchmove', function (e) { if (!tq) return; var t = e.touches[0]; self.az -= (t.clientX - tq[0]) * 0.008; self.el = Math.max(-0.2, Math.min(1.2, self.el + (t.clientY - tq[1]) * 0.006)); tq = [t.clientX, t.clientY]; e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchend', function () { tq = null; });
  }

  Laboratorio.prototype.iniciar = function (params) {
    var p = this.params = Object.assign(this.params, params || {});
    this.bench = P.Ensaio.montar(P.Linhas.por(p.A), P.Linhas.por(p.B), { tensao: p.tensao, pressao: p.pressao, umidade: p.umidade, amp: p.amp, freq: p.freq });
    this.hist = []; this.fim = null; this.rodando = true; this.acum = 0;
  };

  function minInteg(l) { var m = 1; for (var i = 0; i < l.n - 1; i++) if (l.integ[i] < m) m = l.integ[i]; return m; }
  function maxCalor(l) { var m = 0; for (var i = 0; i < l.n - 1; i++) if (l.calor[i] > m) m = l.calor[i]; return m; }
  function minCob(l) { var m = 1; for (var i = 0; i < l.n - 1; i++) if (l.cob[i] < m) m = l.cob[i]; return m; }

  Laboratorio.prototype.passo = function (dt) {
    var b = this.bench; if (!b) return;
    if (this.rodando && !this.fim) {
      this.acum += Math.min(dt, 0.05) * this.vel;
      var m = b.mundo, n = 0;
      while (this.acum >= m.dtFixo && n < 60) {
        P.Ensaio.passo(b, m.dtFixo); this.acum -= m.dtFixo; n++;
        if (m.passoN % 12 === 0) this.hist.push({ t: m.t, a: minInteg(b.A), b: minInteg(b.B), ca: maxCalor(b.A), cb: maxCalor(b.B) });
        if (m.eventos.length) { this.fim = { t: m.t, causa: m.eventos[0].causa, perdedor: b.A.cortada ? 'A' : 'B' }; break; }
        if (m.t > 60) { this.fim = { t: m.t, causa: 'nada', perdedor: null }; break; }
      }
    }
    this.atualizarPainel();
  };

  Laboratorio.prototype.atualizarPainel = function () {
    var b = this.bench, p = this.painel; if (!b || !p) return;
    var m = b.mundo, tA = P.Linhas.por(this.params.A), tB = P.Linhas.por(this.params.B);
    var Tm = P.Ajustes;
    function tmax(po) { return Tm.TEMP_BASE + po.capTerm * Tm.TEMP_POR_PONTO; }
    function set(id, v) { var el = p.querySelector('#' + id); if (el) el.textContent = v; }
    function bar(id, f, cor) { var el = p.querySelector('#' + id); if (el) { el.style.width = Math.max(0, Math.min(100, f * 100)) + '%'; if (cor) el.style.background = cor; } }
    var iA = minInteg(b.A), iB = minInteg(b.B), cA = maxCalor(b.A), cB = maxCalor(b.B);
    set('lab-tempo', m.t.toFixed(1) + ' s');
    bar('lab-ia', iA, iA < 0.35 ? '#ff4b4b' : '#59b6ff'); bar('lab-ib', iB, iB < 0.35 ? '#ff4b4b' : '#59b6ff');
    set('lab-ia-v', Math.round(iA * 100) + '%'); set('lab-ib-v', Math.round(iB * 100) + '%');
    bar('lab-ca', cA / tmax(tA), cA > tmax(tA) * 0.8 ? '#ff4b4b' : '#ffa23b'); bar('lab-cb', cB / tmax(tB), cB > tmax(tB) * 0.8 ? '#ff4b4b' : '#ffa23b');
    set('lab-ca-v', Math.round(cA) + '°/' + Math.round(tmax(tA)) + '°'); set('lab-cb-v', Math.round(cB) + '°/' + Math.round(tmax(tB)) + '°');
    bar('lab-oa', minCob(b.A), '#ffd23b'); bar('lab-ob', minCob(b.B), '#ffd23b');
    set('lab-n', m.stats.Nmax.toFixed(1) + ' N'); set('lab-s', m.stats.smax.toFixed(1) + ' m/s');
    set('lab-ta', (b.A.tensaoMax() / 9.81).toFixed(1) + ' kgf'); set('lab-tb', (b.B.tensaoMax() / 9.81).toFixed(1) + ' kgf');
    var r = p.querySelector('#lab-res');
    if (r) {
      if (!this.fim) r.textContent = this.rodando ? 'Em andamento…' : 'Pausado';
      else if (!this.fim.perdedor) r.textContent = 'Empate: nenhuma linha cortou em ' + this.fim.t.toFixed(0) + ' s.';
      else {
        var venc = this.fim.perdedor === 'A' ? tB : tA, perd = this.fim.perdedor === 'A' ? tA : tB;
        r.textContent = venc.nome + ' cortou ' + perd.nome + ' em ' + this.fim.t.toFixed(1) + ' s' + (this.fim.causa === 'tensao' ? ' (a linha arrebentou de tensão)' : '') + '.';
      }
    }
  };

  Laboratorio.prototype.desenhar = function (dt) {
    var cv = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2) * (P.escalaRes || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var ctx = this.ctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var b = this.bench, cam = this.cam, alvo = [0, b ? b.A.Y[b.A.n >> 1] : 12, 0];
    cam.pos = [alvo[0] + Math.sin(this.az) * Math.cos(this.el) * this.dist, alvo[1] + Math.sin(this.el) * this.dist, alvo[2] + Math.cos(this.az) * Math.cos(this.el) * this.dist];
    var dx = alvo[0] - cam.pos[0], dy = alvo[1] - cam.pos[1], dz = alvo[2] - cam.pos[2];
    cam.yaw = Math.atan2(dx, dz); cam.pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)); cam.fov = 60 * Math.PI / 180;
    cam.atualizar(w, h);
    this.cena.desenhar(ctx, cam, b ? b.mundo : null, { dt: dt, semPipas: true, espessura: 1.6, marca: 2 });
    if (!b) return;
    // lupa
    var sz = Math.min(w, h) * 0.36, mx = w - sz - 12, my = 12;
    ctx.save(); ctx.beginPath(); ctx.rect(mx, my, sz, sz); ctx.clip();
    var c2 = this.cam2; c2.fov = 40 * Math.PI / 180;
    var d2 = 1.4, az2 = this.az + 0.6;
    c2.pos = [alvo[0] + Math.sin(az2) * d2 * 0.9, alvo[1] + 0.35, alvo[2] + Math.cos(az2) * d2 * 0.9];
    var ex = alvo[0] - c2.pos[0], ey = alvo[1] - c2.pos[1], ez = alvo[2] - c2.pos[2];
    c2.yaw = Math.atan2(ex, ez); c2.pitch = Math.atan2(ey, Math.sqrt(ex * ex + ez * ez)); c2.atualizar(sz, sz);
    ctx.translate(mx, my);
    var sc = new P.Cena({ seed: 5 }); sc.faiscas = this.cena.faiscas;
    sc.desenhar(ctx, c2, b.mundo, { dt: 0, semPipas: true, espessura: 9, semSombra: true, marca: 0.6 });
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(mx, my, sz, sz);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(mx, my + sz - 20, sz, 20);
    ctx.fillStyle = '#fff'; ctx.font = '600 12px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('Lupa (espessura ampliada)', mx + 8, my + sz - 10);
    // legenda das linhas
    var tA = P.Linhas.por(this.params.A), tB = P.Linhas.por(this.params.B);
    var lx = w > 760 ? 384 : 12, ly = w > 760 ? 64 : h - 130;
    ctx.fillStyle = 'rgba(8,16,30,0.6)'; ctx.fillRect(lx - 6, ly - 14, 310, 50);
    ctx.fillStyle = tA.cor; ctx.fillRect(lx, ly, 22, 5); ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic'; ctx.font = '600 13px system-ui, sans-serif'; ctx.fillText('A (parada): ' + tA.nome, lx + 28, ly + 6);
    ctx.fillStyle = tB.cor; ctx.fillRect(lx, ly + 22, 22, 5); ctx.fillStyle = '#fff'; ctx.fillText('B (serrando): ' + tB.nome, lx + 28, ly + 28);
    // gráfico de integridade
    var gx = w > 760 ? 384 : 12, gy = h - 92, gw = Math.min(260, w * 0.4), gh = 78;
    ctx.fillStyle = 'rgba(8,16,30,0.6)'; ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.strokeRect(gx, gy, gw, gh);
    var H = this.hist, tmax = Math.max(8, H.length ? H[H.length - 1].t : 8);
    function trilha(key, cor) { ctx.strokeStyle = cor; ctx.lineWidth = 2; ctx.beginPath(); for (var i = 0; i < H.length; i++) { var x = gx + H[i].t / tmax * gw, y = gy + gh - H[i][key] * (gh - 6) - 3; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
    trilha('a', tA.cor); trilha('b', tB.cor);
    ctx.fillStyle = '#cfd8ff'; ctx.font = '11px system-ui, sans-serif'; ctx.fillText('integridade × tempo', gx + 6, gy + 12);
  };

  /* ───── tabela todos contra todos (calculada na hora, em lotes, para não travar) ───── */
  Laboratorio.matriz = function (tMax, progresso, pronto) {
    var ids = P.Linhas.lista.map(function (p) { return p.id; }), res = {}, i = 0, j = 0, t0 = Date.now();
    function lote() {
      var ini = Date.now();
      while (i < ids.length && Date.now() - ini < 30) {
        var a = ids[i], b = ids[j]; res[a] = res[a] || {};
        var r = P.Ensaio.rodar(P.Linhas.por(a), P.Linhas.por(b), { tMax: tMax || 30 });
        res[a][b] = { perdedor: r.perdedor, t: r.t, causa: r.causa };
        j++; if (j >= ids.length) { j = 0; i++; }
      }
      if (progresso) progresso(i / ids.length);
      if (i < ids.length) setTimeout(lote, 0); else pronto({ ids: ids, res: res, ms: Date.now() - t0 });
    }
    lote();
  };

  P.Laboratorio = Laboratorio;
})();
