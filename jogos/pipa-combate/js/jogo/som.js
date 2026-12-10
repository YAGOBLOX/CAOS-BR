/* PIPA · sons gerados na hora com WebAudio (sem arquivos): corte de faca, linha serrando, vento. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};
  var S = P.Som = { ctx: null, mestre: null, serra: null, vento: null, ligado: true };

  function ruido(ac, seg) {
    var n = Math.floor(ac.sampleRate * seg), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  /* precisa ser chamado dentro de um clique/toque do jogador (política dos navegadores) */
  S.ligar = function () {
    try {
      if (!S.ctx) {
        var AC = G.AudioContext || G.webkitAudioContext; if (!AC) return;
        var ac = S.ctx = new AC();
        S.mestre = ac.createGain(); S.mestre.gain.value = 0.7; S.mestre.connect(ac.destination);
        S.buf = ruido(ac, 2);
        // linha serrando: chiado agudo contínuo, volume controlado a cada quadro
        var fonte = ac.createBufferSource(); fonte.buffer = S.buf; fonte.loop = true;
        var hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 5200; hp.Q.value = 0.9;
        S.serra = ac.createGain(); S.serra.gain.value = 0;
        fonte.connect(hp); hp.connect(S.serra); S.serra.connect(S.mestre); fonte.start();
        // vento: ruído grave, bem baixinho
        var fv = ac.createBufferSource(); fv.buffer = S.buf; fv.loop = true;
        var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
        S.vento = ac.createGain(); S.vento.gain.value = 0.05;
        fv.connect(lp); lp.connect(S.vento); S.vento.connect(S.mestre); fv.start();
      }
      if (S.ctx.state === 'suspended') S.ctx.resume();
    } catch (e) {}
  };

  S.volume = function (v) { if (S.mestre) S.mestre.gain.value = v; };

  /* nível 0..1 de serragem entre as linhas */
  S.serrando = function (nivel) {
    if (!S.ctx || !S.serra) return;
    var alvo = Math.min(0.09, nivel * 0.09);
    S.serra.gain.setTargetAtTime(alvo, S.ctx.currentTime, 0.04);
  };

  S.ventoNivel = function (v) {
    if (!S.ctx || !S.vento) return;
    S.vento.gain.setTargetAtTime(0.03 + Math.min(0.1, v * 0.01), S.ctx.currentTime, 0.3);
  };

  /* corte de faca: "xiiing" metálico (varrida de ruído + toque agudo + pancada grave) */
  S.corte = function (grave) {
    var ac = S.ctx; if (!ac) return;
    var t = ac.currentTime + 0.005, esc = grave ? 0.62 : 1, i;
    // varrida (a lâmina cortando o ar)
    var fonte = ac.createBufferSource(); fonte.buffer = S.buf;
    var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(1100 * esc, t); bp.frequency.exponentialRampToValueAtTime(9500 * esc, t + 0.16);
    var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.025); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    fonte.connect(bp); bp.connect(g); g.connect(S.mestre); fonte.start(t, Math.random()); fonte.stop(t + 0.3);
    // toque metálico: parciais inarmônicos que vão sumindo
    var parc = [[3150, 0.22, 0.9], [4720, 0.14, 0.7], [6980, 0.09, 0.5], [9300, 0.05, 0.35]];
    for (i = 0; i < parc.length; i++) {
      var o = ac.createOscillator(), og = ac.createGain();
      o.type = 'sine'; o.frequency.value = parc[i][0] * esc * (0.99 + Math.random() * 0.02);
      og.gain.setValueAtTime(0.0001, t + 0.06); og.gain.exponentialRampToValueAtTime(parc[i][1], t + 0.075); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.06 + parc[i][2]);
      o.connect(og); og.connect(S.mestre); o.start(t + 0.06); o.stop(t + 1.1);
    }
    // pancada
    var b = ac.createOscillator(), bg = ac.createGain();
    b.type = 'sine'; b.frequency.setValueAtTime(190 * esc, t + 0.05); b.frequency.exponentialRampToValueAtTime(55, t + 0.2);
    bg.gain.setValueAtTime(0.0001, t + 0.05); bg.gain.exponentialRampToValueAtTime(0.55, t + 0.06); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    b.connect(bg); bg.connect(S.mestre); b.start(t + 0.05); b.stop(t + 0.3);
  };

  /* quando a SUA linha é cortada: mesmo golpe, porém mais grave e com um "ooh" descendente */
  S.perdeu = function () {
    var ac = S.ctx; if (!ac) return;
    S.corte(true);
    var t = ac.currentTime + 0.12, o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(95, t + 0.55);
    lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(lp); lp.connect(g); g.connect(S.mestre); o.start(t); o.stop(t + 0.65);
  };

  /* estalo curto de puxão na linha */
  S.puxao = function () {
    var ac = S.ctx; if (!ac) return;
    var t = ac.currentTime, f = ac.createBufferSource(); f.buffer = S.buf;
    var bp = ac.createBiquadFilter(); bp.type = 'highpass'; bp.frequency.value = 2400;
    var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    f.connect(bp); bp.connect(g); g.connect(S.mestre); f.start(t, Math.random()); f.stop(t + 0.12);
  };
})();
