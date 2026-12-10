/* PIPA · bancada de ensaio: duas linhas esticadas se cruzam e uma serra a outra.
   Serve para (1) calibrar o balanceamento no Node e (2) a tela "Laboratório de linhas" do jogo.
   Linha A fica parada na direção x; linha B (direção z) desliza para frente e para trás e é pressionada contra A. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  function montar(poteA, poteB, o) {
    o = o || {};
    var vao = o.vao || 45;                       // distância entre as pontas (m)
    var altura = 12;
    var tens = o.tensao != null ? o.tensao : 0.25;   // fração da resistência de cada linha
    var mundo = new P.Mundo({ vento: { vel: 0, rajada: 0 }, umidade: o.umidade || 0 });
    mundo.dtFixo = 1 / 240;

    function criar(pote, grupo, p0, p1) {
      var l = new P.LinhaSim(pote, { grupo: grupo });
      l.prendePipa = true; l.prendeMao = true;
      l.iniciar(p0, p1, Math.sqrt((p0[0] - p1[0]) * (p0[0] - p1[0]) + (p0[1] - p1[1]) * (p0[1] - p1[1]) + (p0[2] - p1[2]) * (p0[2] - p1[2])));
      var eps = Math.min(0.9, tens * pote.fb * P.G / l.EA);
      for (var i = 0; i < l.n - 1; i++) l.rest[i] *= (1 - eps);
      l.recalcMassas();
      l.vCarretel = 0;
      mundo.addLinha(l);
      return l;
    }
    var h = vao / 2;
    var A = criar(poteA, 1, [-h, altura, 0], [h, altura, 0]);
    var B = criar(poteB, 2, [0.02, altura + 0.12, -h], [0.02, altura + 0.12, h]);
    A.cab = [-h, altura, 0]; A.mao = [h, altura, 0]; A.cabV = [0, 0, 0]; A.maoV = [0, 0, 0];
    return { mundo: mundo, A: A, B: B, vao: vao, altura: altura, o: o,
      freq: o.freq || 1.6, amp: o.amp || 1.0, pressao: o.pressao != null ? o.pressao : 2.5 };
  }

  /* um passo da bancada; B é movida (serrar) e depressionada em direção a A */
  function passoBancada(b, dt) {
    var m = b.mundo, t = m.t, h = b.vao / 2;
    var ramp = Math.min(1, t / 3);                              // pressão sobe devagar
    function zDe(tt) { var u = Math.min(1, Math.max(0, tt / 2.5)); return Math.sin(tt * 2 * Math.PI * b.freq) * b.amp * u * u * (3 - 2 * u); }
    var dz = zDe(t);                                                // serrar ao longo de B (amplitude sobe suave)
    var dzv = (zDe(t + dt) - dz) / dt;
    var y = b.altura + 0.12 - b.pressao * ramp - 0.12 * ramp * 0;
    var A = b.A, B = b.B;
    B.cab = [0.02, y, -h + dz]; B.cabV = [0, 0, dzv];
    B.mao = [0.02, y, h + dz]; B.maoV = [0, 0, dzv];
    m.passoFixo(m.dtFixo);
  }

  /* roda o ensaio até uma das linhas romper (ou o tempo acabar) */
  function rodar(poteA, poteB, o) {
    o = o || {};
    var b = montar(poteA, poteB, o);
    var max = o.tMax || 40, m = b.mundo;
    var resultado = { vencedor: null, perdedor: null, t: null, causa: null, A: poteA.id, B: poteB.id, Nmax: 0, smax: 0, integA: 1, integB: 1, calorMax: 0 };
    while (m.t < max) {
      passoBancada(b, m.dtFixo);
      if (m.stats.Nmax > resultado.Nmax) resultado.Nmax = m.stats.Nmax;
      if (m.stats.smax > resultado.smax) resultado.smax = m.stats.smax;
      if (m.eventos.length) {
        var e = m.eventos[0];
        resultado.t = e.t; resultado.causa = e.causa;
        resultado.perdedor = e.linha === poteA.id && b.A.cortada ? 'A' : (b.B.cortada ? 'B' : 'A');
        // quem rompeu: a linha cujo grupo foi dividido
        resultado.perdedor = (b.A.cortada ? 'A' : 'B');
        resultado.vencedor = resultado.perdedor === 'A' ? 'B' : 'A';
        break;
      }
    }
    var i, ma = 1, mb = 1, ca = 0, cb = 0;
    for (i = 0; i < b.A.n - 1; i++) { if (b.A.integ[i] < ma) ma = b.A.integ[i]; if (b.A.calor[i] > ca) ca = b.A.calor[i]; }
    for (i = 0; i < b.B.n - 1; i++) { if (b.B.integ[i] < mb) mb = b.B.integ[i]; if (b.B.calor[i] > cb) cb = b.B.calor[i]; }
    resultado.integA = ma; resultado.integB = mb; resultado.calorMax = Math.max(ca, cb);
    resultado.bancada = b;
    return resultado;
  }

  P.Ensaio = { montar: montar, passo: passoBancada, rodar: rodar };
})();
